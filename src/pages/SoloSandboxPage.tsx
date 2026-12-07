import { useCallback, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, FlaskConical, RefreshCw } from 'lucide-react';
import { GameBoardView } from '../components/GameBoardView';
import { StageBackground, type StageTone } from '../components/StageBackground';
import { applySeriesWin, getReaction } from '../engine/extras';
import {
  applyClue,
  applyEndTurn,
  createBoard,
  resolveGuess,
  sanitizePackIds,
} from '../engine/rules';
import type {
  BuiltInPackId,
  PackId,
  PendingGuess,
  Player,
  RoomPublicState,
  RoomSecretState,
  Team,
} from '../engine/types';
import { ALL_PACK_IDS } from '../engine/words';

interface SoloSandboxPageProps {
  initialPacks: PackId[];
  playerName: string;
  playerAvatar: string | null;
  onExitHome: () => void;
}

type SoloSeatId = 'blue_sm' | 'blue_op' | 'red_sm' | 'red_op';

const SHORT_PACK_LABEL: Record<BuiltInPackId, string> = {
  pop_culture: 'Movies',
  classic: 'Classic',
  tech: 'Tech',
  travel: 'Food',
};

function makePlayers(displayName: string, avatar: string | null): Record<string, Player> {
  const cleanName = displayName.trim() || 'You';
  const now = Date.now();
  return {
    blue_sm: {
      uid: 'blue_sm',
      name: `${cleanName} (SM)`,
      team: 'blue',
      role: 'spymaster',
      online: true,
      joinedAt: now,
      avatar: avatar ?? 'a01',
    },
    blue_op: {
      uid: 'blue_op',
      name: cleanName,
      team: 'blue',
      role: 'operative',
      online: true,
      joinedAt: now,
      avatar: avatar ?? 'a02',
    },
    red_sm: {
      uid: 'red_sm',
      name: 'Red SM',
      team: 'red',
      role: 'spymaster',
      online: true,
      joinedAt: now,
      avatar: 'a05',
    },
    red_op: {
      uid: 'red_op',
      name: 'Red Op',
      team: 'red',
      role: 'operative',
      online: true,
      joinedAt: now,
      avatar: 'a06',
    },
  };
}

function buildSoloBoard(
  packIds: PackId[],
  players: Record<string, Player>,
  prevWords: readonly string[] = [],
  boardVersion = 1,
  series = { redWins: 0, blueWins: 0, length: 3 as const },
): { publicState: RoomPublicState; secretState: RoomSecretState } {
  const cleanPacks = sanitizePackIds(packIds);
  const board = createBoard(cleanPacks, prevWords);
  const now = Date.now();
  return {
    publicState: {
      meta: {
        code: 'SOLO01',
        hostUid: 'blue_sm',
        status: 'playing',
        packIds: cleanPacks,
        startingTeam: board.startingTeam,
        currentTurn: board.startingTeam,
        phase: 'clue',
        guessesRemaining: 0,
        guessesMadeThisTurn: 0,
        turnNumber: 1,
        boardVersion,
        winner: null,
        winReason: null,
        startRequestedAt: null,
        createdAt: now,
        updatedAt: now,
      },
      scores: board.scores,
      players,
      words: board.words,
      revealed: {},
      votes: {},
      pendingGuess: null,
      clues: {},
      rerollRequest: null,
      series,
      customWords: [],
      reactions: {},
    },
    secretState: {
      boardVersion,
      keycard: board.keycard,
    },
  };
}

function seatForTurn(team: Team, phase: 'clue' | 'guess'): SoloSeatId {
  if (team === 'blue') return phase === 'clue' ? 'blue_sm' : 'blue_op';
  return phase === 'clue' ? 'red_sm' : 'red_op';
}

export function SoloSandboxPage({
  initialPacks,
  playerName,
  playerAvatar,
  onExitHome,
}: SoloSandboxPageProps) {
  const players = useMemo(() => makePlayers(playerName, playerAvatar), [playerName, playerAvatar]);
  const [state, setState] = useState(() => buildSoloBoard(initialPacks, players));
  const [autoFollow, setAutoFollow] = useState(true);
  const [manualSeat, setManualSeat] = useState<SoloSeatId>(() =>
    seatForTurn(state.publicState.meta.currentTurn, 'clue'),
  );
  const [barExpanded, setBarExpanded] = useState(false);

  const { publicState, secretState } = state;
  const activeSeatId: SoloSeatId = autoFollow
    ? seatForTurn(publicState.meta.currentTurn, publicState.meta.phase)
    : manualSeat;
  const currentPlayer = players[activeSeatId]!;

  const dealFresh = useCallback(
    (nextPacks?: PackId[]) => {
      setState((prev) =>
        buildSoloBoard(
          nextPacks ?? prev.publicState.meta.packIds,
          players,
          prev.publicState.words,
          prev.publicState.meta.boardVersion + 1,
          prev.publicState.series as { redWins: number; blueWins: number; length: 3 },
        ),
      );
    },
    [players],
  );

  const toggleSoloPack = (id: BuiltInPackId) => {
    const current = publicState.meta.packIds;
    const next = current.includes(id)
      ? current.length > 1
        ? current.filter((p) => p !== id)
        : current
      : [...current, id];
    dealFresh(next);
  };

  const handleSubmitClue = async (word: string, count: number) => {
    setState((prev) => {
      const smUid = prev.publicState.meta.currentTurn === 'blue' ? 'blue_sm' : 'red_sm';
      const sm = prev.publicState.players[smUid]!;
      const res = applyClue(prev.publicState, word, count, sm, Date.now());
      if (!res.ok) throw new Error(res.error);
      return {
        ...prev,
        publicState: {
          ...prev.publicState,
          meta: res.value.nextMeta,
          clues: {
            ...prev.publicState.clues,
            [res.value.clueEntry.id]: res.value.clueEntry,
          },
          votes: {},
        },
      };
    });
  };

  const handleToggleVote = async (cardIndex: number) => {
    setState((prev) => {
      const key = String(cardIndex);
      const cardVotes = { ...(prev.publicState.votes[key] ?? {}) };
      if (cardVotes[activeSeatId]) {
        delete cardVotes[activeSeatId];
      } else {
        cardVotes[activeSeatId] = true;
      }
      return {
        ...prev,
        publicState: {
          ...prev.publicState,
          votes: { ...prev.publicState.votes, [key]: cardVotes },
        },
      };
    });
  };

  const handleLockGuess = async (cardIndex: number) => {
    setState((prev) => {
      const opUid = prev.publicState.meta.currentTurn === 'blue' ? 'blue_op' : 'red_op';
      const op = prev.publicState.players[opUid]!;
      const pending: PendingGuess = {
        cardIndex,
        byUid: op.uid,
        byName: op.name,
        team: prev.publicState.meta.currentTurn,
        timestamp: Date.now(),
      };
      const res = resolveGuess(prev.publicState, prev.secretState.keycard, pending, Date.now());
      if (!res.ok) return prev;

      const nextClues = { ...prev.publicState.clues };
      if (res.value.clueId && nextClues[res.value.clueId]) {
        const entry = nextClues[res.value.clueId]!;
        nextClues[res.value.clueId] = {
          ...entry,
          guesses: [...(entry.guesses ?? []), res.value.guessRecord],
        };
      }

      const winner = res.value.nextMeta.status === 'finished' ? res.value.nextMeta.winner : null;
      return {
        ...prev,
        publicState: {
          ...prev.publicState,
          meta: res.value.nextMeta,
          scores: res.value.nextScores,
          revealed: {
            ...prev.publicState.revealed,
            [String(cardIndex)]: res.value.revealedColor,
          },
          votes: {},
          pendingGuess: null,
          clues: nextClues,
          series: winner ? applySeriesWin(prev.publicState.series, winner) : prev.publicState.series,
        },
      };
    });
  };

  const handleEndTurn = async () => {
    setState((prev) => {
      const opUid = prev.publicState.meta.currentTurn === 'blue' ? 'blue_op' : 'red_op';
      const op = prev.publicState.players[opUid]!;
      const res = applyEndTurn(prev.publicState, op, Date.now());
      if (!res.ok) return prev;
      return {
        ...prev,
        publicState: {
          ...prev.publicState,
          meta: res.value,
          votes: {},
        },
      };
    });
  };

  const handleSendReaction = async (reactionId: string) => {
    if (!getReaction(reactionId)) return;
    const now = Date.now();
    setState((prev) => ({
      ...prev,
      publicState: {
        ...prev.publicState,
        reactions: {
          ...prev.publicState.reactions,
          [activeSeatId]: { id: `${activeSeatId}_${now}`, value: reactionId, ts: now },
        },
      },
    }));
  };

  let tone: StageTone = publicState.meta.currentTurn;
  if (publicState.meta.status === 'finished' && publicState.meta.winner) {
    tone = publicState.meta.winner;
  }

  return (
    <>
      <StageBackground tone={tone} />
      <GameBoardView
        publicState={publicState}
        secretState={currentPlayer.role === 'spymaster' || publicState.meta.status === 'finished' ? secretState : null}
        currentPlayer={currentPlayer}
        busy={false}
        onSubmitClue={handleSubmitClue}
        onToggleVote={handleToggleVote}
        onLockGuess={handleLockGuess}
        onCancelPendingGuess={async () => undefined}
        onResolvePendingGuess={async () => undefined}
        onEndTurn={handleEndTurn}
        onRespondReroll={async () => undefined}
        onStartRematch={async () => dealFresh()}
        onReturnToLobby={async () => onExitHome()}
        onOpenShare={() => undefined}
        onOpenReroll={() => dealFresh()}
        onLeave={onExitHome}
        onSendReaction={handleSendReaction}
      />

      {/* Compact Solo Sandbox floating controller */}
      <div className="solo-dock" data-expanded={barExpanded} role="region" aria-label="Solo test controls">
        <div className="solo-dock-row">
          <button
            type="button"
            className="solo-chip solo-chip-brand"
            onClick={() => setBarExpanded((e) => !e)}
            title="Toggle solo test controls"
          >
            <FlaskConical size={13} aria-hidden="true" />
            <span>SOLO</span>
            {barExpanded ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
          </button>

          <button
            type="button"
            className="solo-chip"
            data-active={autoFollow}
            onClick={() => setAutoFollow((a) => !a)}
            title="Automatically switch between Spymaster and Operative each turn"
          >
            Auto
          </button>

          {(
            [
              ['blue_sm', 'B·SM'],
              ['blue_op', 'B·Op'],
              ['red_sm', 'R·SM'],
              ['red_op', 'R·Op'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="solo-chip"
              data-team={id.startsWith('blue') ? 'blue' : 'red'}
              data-active={!autoFollow && manualSeat === id}
              data-current={activeSeatId === id}
              onClick={() => {
                setAutoFollow(false);
                setManualSeat(id);
              }}
            >
              {label}
            </button>
          ))}

          <button
            type="button"
            className="solo-chip solo-chip-deal"
            onClick={() => dealFresh()}
            title="Deal a fresh 25-card board immediately"
          >
            <RefreshCw size={12} aria-hidden="true" />
            <span>New Deal</span>
          </button>
        </div>

        {barExpanded && (
          <div className="solo-dock-packs">
            {ALL_PACK_IDS.map((id) => {
              const selected = publicState.meta.packIds.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  className="solo-pack-pill"
                  data-selected={selected}
                  onClick={() => toggleSoloPack(id)}
                >
                  {SHORT_PACK_LABEL[id]}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
