import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Flag,
  Lock,
  LogOut,
  Maximize2,
  Menu,
  Minus,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  Send,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { play, playReveal, playVictory } from '../audio/sfx';
import { useSfxMuted } from '../audio/useSfx';
import {
  UNLIMITED_GUESSES,
  formatClueCount,
  getLatestClueForTurn,
  validateClue,
} from '../engine/rules';
import type { ClueEntry, Player, RoomPublicState, RoomSecretState, SeriesState, Team } from '../engine/types';
import { computeRecap, getSeriesWinner } from '../engine/extras';
import { getPackName } from '../engine/words';
import { ReactionBar, ReactionLayer } from './Reactions';
import { getSpymasterArt } from './art';
import { CardLookupPopover } from './CardLookupPopover';
import { ClueDropdown } from './ClueDropdown';
import { ClueHistoryContent } from './ClueHistoryDrawer';
import {
  BoardSketchCanvas,
  NOTEPAD_COLORS,
  NotepadNotesPane,
  NotepadToolbar,
  type SketchStroke,
} from './OperativeNotepad';
import { TeamPanel } from './TeamPanel';
import { WordCard } from './WordCard';

interface GameBoardViewProps {
  publicState: RoomPublicState;
  secretState: RoomSecretState | null;
  currentPlayer: Player;
  busy: boolean;
  onSubmitClue: (word: string, count: number) => Promise<void>;
  onToggleVote: (cardIndex: number) => Promise<void>;
  onLockGuess: (cardIndex: number) => Promise<void>;
  onCancelPendingGuess: () => Promise<void>;
  onResolvePendingGuess: () => Promise<void>;
  onEndTurn: () => Promise<void>;
  onRespondReroll: (approve: boolean) => Promise<void>;
  onStartRematch: () => Promise<void>;
  onReturnToLobby: () => Promise<void>;
  onOpenShare: () => void;
  onOpenReroll: () => void;
  onLeave: () => void;
  onSendReaction: (reactionId: string) => Promise<void>;
}

/** Cycle order for the clue-count stepper: 1..9, then 0, then ∞. */
const COUNT_SEQUENCE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, UNLIMITED_GUESSES] as const;

const TEAM_SIDE: Record<Team, 'left' | 'right'> = { blue: 'left', red: 'right' };
const FLIP_SETTLE_MS = 1900;

const CONFETTI_COLORS = ['#ffd23f', '#ffffff', '#5cc2ff', '#ff7f61', '#3ccf7e'];

interface Announcement {
  key: string;
  team: Team;
  title: string;
  sub: string;
}

function teamName(team: Team): string {
  return team === 'red' ? 'RED' : 'BLUE';
}

function supportsFullscreen(): boolean {
  return typeof document !== 'undefined' && Boolean(document.fullscreenEnabled);
}

async function enterLandscapeFullscreen(): Promise<void> {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    }
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (o: 'landscape') => Promise<void>;
    };
    await orientation.lock?.('landscape');
  } catch {
    // Orientation lock is unsupported on some browsers (e.g., iOS Safari); ignore.
  }
}

export function GameBoardView({
  publicState,
  secretState,
  currentPlayer,
  busy,
  onSubmitClue,
  onToggleVote,
  onLockGuess,
  onCancelPendingGuess,
  onResolvePendingGuess,
  onEndTurn,
  onRespondReroll,
  onStartRematch,
  onReturnToLobby,
  onOpenShare,
  onOpenReroll,
  onLeave,
  onSendReaction,
}: GameBoardViewProps) {
  const [clueWord, setClueWord] = useState('');
  const [countIdx, setCountIdx] = useState(1);
  const [clueError, setClueError] = useState<string | null>(null);
  const [selectedCard, setSelectedCard] = useState<number | null>(null);
  const [peekShield, setPeekShield] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cluesOpen, setCluesOpen] = useState(false);
  const [lookupWord, setLookupWord] = useState<string | null>(null);
  const [notepadOpen, setNotepadOpen] = useState(false);
  const [sketchStrokes, setSketchStrokes] = useState<SketchStroke[]>([]);
  const [redoStrokes, setRedoStrokes] = useState<SketchStroke[]>([]);
  const [sketchColor, setSketchColor] = useState<string>(NOTEPAD_COLORS[1].hex);
  const [sketchEraser, setSketchEraser] = useState(false);
  const [notepadNotes, setNotepadNotes] = useState('');
  const [announce, setAnnounce] = useState<Announcement | null>(null);
  const [showVictory, setShowVictory] = useState(false);
  const [shake, setShake] = useState(false);
  const [muted, toggleMuted] = useSfxMuted();

  const { meta, words, revealed, votes, pendingGuess, rerollRequest, players, scores } = publicState;
  const isFinished = meta.status === 'finished';
  const isSpymaster = currentPlayer.role === 'spymaster';
  const myTeam: Team | null = currentPlayer.team === 'spectator' ? null : currentPlayer.team;
  const isActiveTeam = myTeam === meta.currentTurn;
  const canGiveClue = !isFinished && isSpymaster && isActiveTeam && meta.phase === 'clue';
  const canGuess = !isFinished && !isSpymaster && isActiveTeam && meta.phase === 'guess';
  const showKeycard = Boolean(secretState && ((isSpymaster && !peekShield) || isFinished));
  const activeClue = getLatestClueForTurn(publicState.clues, meta.turnNumber, meta.currentTurn);
  const effectiveSelected =
    canGuess && selectedCard !== null && !revealed[String(selectedCard)] ? selectedCard : null;
  const clueCount = COUNT_SEQUENCE[countIdx] ?? 1;
  const tone: Team = isFinished && meta.winner ? meta.winner : meta.currentTurn;

  // Automatically lock screen to landscape when a match starts (supported on Android PWAs & fullscreen browsers)
  useEffect(() => {
    const orientation =
      typeof screen !== 'undefined'
        ? (screen.orientation as ScreenOrientation & {
            lock?: (o: 'landscape') => Promise<void>;
            unlock?: () => void;
          })
        : null;
    if (!orientation?.lock) return undefined;
    void orientation.lock('landscape').catch(() => {
      // iOS Safari and non-fullscreen desktop browsers require manual rotation; handled by the portrait gate.
    });
    return () => {
      try {
        orientation.unlock?.();
      } catch {
        // Ignore unlock errors on unsupported browsers
      }
    };
  }, []);

  // Turn-change announcement ribbon
  const turnKey = `${meta.boardVersion}:${meta.turnNumber}:${meta.currentTurn}`;
  const myTeamRef = useRef(myTeam);
  const isSpymasterRef = useRef(isSpymaster);
  myTeamRef.current = myTeam;
  isSpymasterRef.current = isSpymaster;

  useEffect(() => {
    if (meta.status !== 'playing') return undefined;
    const team = meta.currentTurn;
    const mine = myTeamRef.current === team;
    const sub = mine
      ? isSpymasterRef.current
        ? 'Spymaster — give your team a clue!'
        : 'Get ready — your Spymaster is thinking…'
      : 'Opponents are up. Stay sharp!';
    const isOpening = meta.turnNumber === 1;
    // Small delay so a card flip can land before the ribbon sweeps in.
    const startTimer = window.setTimeout(
      () => {
        play('turn');
        setAnnounce({
          key: turnKey,
          team,
          title: isOpening ? `${teamName(team)} TEAM GOES FIRST` : `${teamName(team)} TEAM'S TURN`,
          sub,
        });
      },
      isOpening ? 200 : FLIP_SETTLE_MS - 300,
    );
    const endTimer = window.setTimeout(() => setAnnounce(null), (isOpening ? 200 : FLIP_SETTLE_MS - 300) + 2250);
    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(endTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnKey, meta.status]);

  // Victory overlay + assassin screen shake
  useEffect(() => {
    if (!isFinished) {
      setShowVictory(false);
      setShake(false);
      return undefined;
    }
    const timers: number[] = [];
    if (meta.winReason === 'assassin') {
      timers.push(window.setTimeout(() => setShake(true), 1150));
      timers.push(window.setTimeout(() => setShake(false), 1900));
    }
    timers.push(
      window.setTimeout(() => {
        setShowVictory(true);
        playVictory(myTeamRef.current === null || myTeamRef.current === meta.winner);
      }, FLIP_SETTLE_MS + 250),
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFinished, meta.winReason, meta.boardVersion]);

  // Card reveal sounds: whoosh on flip start, team-relative sting on landing.
  const prevRevealedRef = useRef<Record<string, string>>(revealed);
  const prevBoardRef = useRef(meta.boardVersion);
  useEffect(() => {
    if (prevBoardRef.current !== meta.boardVersion) {
      prevBoardRef.current = meta.boardVersion;
      prevRevealedRef.current = revealed;
      // Clear local operative sketchpad & notes when a fresh board is dealt.
      setSketchStrokes([]);
      setRedoStrokes([]);
      setNotepadNotes('');
      setNotepadOpen(false);
      setLookupWord(null);
      play('deal');
      return undefined;
    }
    const prev = prevRevealedRef.current;
    prevRevealedRef.current = revealed;
    const fresh = Object.keys(revealed).filter((k) => !prev[k]);
    if (fresh.length === 0) return undefined;
    const color = revealed[fresh[0]!]!;
    play('flip');
    const timer = window.setTimeout(() => playReveal(color, myTeamRef.current), 1180);
    return () => window.clearTimeout(timer);
  }, [revealed, meta.boardVersion]);

  // Clue chime when a new clue appears
  const clueId = activeClue?.id ?? null;
  const prevClueRef = useRef(clueId);
  useEffect(() => {
    if (clueId && clueId !== prevClueRef.current) play('clue');
    prevClueRef.current = clueId;
  }, [clueId]);

  // Teammate vote pops
  const voteCount = Object.values(votes).reduce((n, m) => n + Object.keys(m ?? {}).length, 0);
  const prevVoteCount = useRef(voteCount);
  useEffect(() => {
    if (voteCount > prevVoteCount.current) play('vote');
    prevVoteCount.current = voteCount;
  }, [voteCount]);

  const handleClueSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const check = validateClue(clueWord, clueCount, words, revealed);
    if (!check.ok) {
      setClueError(check.error);
      return;
    }
    setClueError(null);
    await onSubmitClue(check.value.word, check.value.count);
    setClueWord('');
    setCountIdx(1);
  };

  const stepCount = (delta: number) => {
    setCountIdx((prev) => (prev + delta + COUNT_SEQUENCE.length) % COUNT_SEQUENCE.length);
  };

  const unlimitedIdx = COUNT_SEQUENCE.indexOf(UNLIMITED_GUESSES);
  const isUnlimitedSelected = clueCount === UNLIMITED_GUESSES;
  const toggleUnlimited = () => {
    setCountIdx((prev) => (prev === unlimitedIdx ? 1 : unlimitedIdx));
  };

  const handleCardSelect = (index: number) => {
    if (!canGuess || pendingGuess) return;
    // Second tap on the already-selected card flips it.
    if (effectiveSelected === index) {
      void handleLock();
      return;
    }
    play('select');
    // Move my vote from the previously selected card to this one.
    if (effectiveSelected !== null && votes[String(effectiveSelected)]?.[currentPlayer.uid]) {
      void onToggleVote(effectiveSelected);
    }
    setSelectedCard(index);
    if (!votes[String(index)]?.[currentPlayer.uid]) {
      void onToggleVote(index);
    }
  };

  const handleLock = async () => {
    if (effectiveSelected === null) return;
    const idx = effectiveSelected;
    play('lock');
    setSelectedCard(null);
    await onLockGuess(idx);
  };

  // ----- Banner title -----
  let banner: ReactNode;
  const turnTeam = meta.currentTurn;
  if (isFinished && meta.winner) {
    banner = (
      <>
        {teamName(meta.winner)} TEAM{' '}
        <span className="hl" data-team={meta.winner}>
          WINS!
        </span>
      </>
    );
  } else if (canGiveClue) {
    banner = (
      <>
        GIVE YOUR{' '}
        <span className="hl" data-team={turnTeam}>
          CLUE!
        </span>
      </>
    );
  } else if (canGuess) {
    banner = (
      <>
        MAKE YOUR{' '}
        <span className="hl" data-team={turnTeam}>
          GUESSES!
        </span>
      </>
    );
  } else if (meta.phase === 'clue') {
    banner = (
      <>
        <span className="hl" data-team={turnTeam}>
          {teamName(turnTeam)}
        </span>{' '}
        SPYMASTER&apos;S MOVE
      </>
    );
  } else {
    banner = (
      <>
        <span className="hl" data-team={turnTeam}>
          {teamName(turnTeam)}
        </span>{' '}
        TEAM IS GUESSING
      </>
    );
  }

  const canApproveReroll =
    rerollRequest !== null &&
    isSpymaster &&
    ((myTeam === 'red' && !rerollRequest.redApproved) ||
      (myTeam === 'blue' && !rerollRequest.blueApproved));

  // ----- Bottom bubble content -----
  let bubble: ReactNode;
  if (pendingGuess && !isFinished) {
    bubble = (
      <>
        <Lock size={20} aria-hidden="true" />
        <span className="clue-status">
          {pendingGuess.byName} picked <strong>{words[pendingGuess.cardIndex] ?? '…'}</strong>
          <span className="thinking-dots" aria-hidden="true">
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        </span>
        {isSpymaster && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={busy}
            onClick={() => void onResolvePendingGuess()}
          >
            Reveal
          </button>
        )}
        {pendingGuess.byUid === currentPlayer.uid && (
          <button type="button" className="btn btn-sm" disabled={busy} onClick={() => void onCancelPendingGuess()}>
            Undo
          </button>
        )}
      </>
    );
  } else if (canGiveClue) {
    bubble = (
      <form className="clue-form" onSubmit={(e) => void handleClueSubmit(e)}>
        <label htmlFor="clue-word-input" className="sr-only">
          One-word clue
        </label>
        <input
          id="clue-word-input"
          className="clue-input"
          type="text"
          placeholder="TYPE A CLUE"
          value={clueWord}
          maxLength={30}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          onChange={(e) => {
            setClueWord(e.target.value);
            if (clueError) setClueError(null);
          }}
        />
        <span className="stepper" role="group" aria-label="Number of cards for this clue">
          <button type="button" onClick={() => stepCount(-1)} aria-label="Fewer">
            <Minus aria-hidden="true" />
          </button>
          <span className="stepper-value" data-team={turnTeam} aria-live="polite">
            {formatClueCount(clueCount)}
          </span>
          <button type="button" onClick={() => stepCount(1)} aria-label="More">
            <Plus aria-hidden="true" />
          </button>
        </span>
        <button
          type="button"
          className="inf-btn"
          data-active={isUnlimitedSelected}
          aria-pressed={isUnlimitedSelected}
          onClick={toggleUnlimited}
          title="Infinite selection mode — operatives can flip any number of cards"
          aria-label="Infinite guesses mode"
        >
          ∞
        </button>
        <button
          type="submit"
          className={`btn ${turnTeam === 'red' ? 'btn-red' : 'btn-blue'} btn-sm`}
          disabled={busy || !clueWord.trim()}
        >
          <Send size={15} aria-hidden="true" />
          Send
        </button>
        {clueError && (
          <span className="clue-error" role="alert">
            {clueError}
          </span>
        )}
      </form>
    );
  } else if (meta.phase === 'guess' && activeClue && !isFinished) {
    const total = meta.guessesRemaining === UNLIMITED_GUESSES ? 0 : activeClue.count + 1;
    const used = meta.guessesMadeThisTurn;
    const clueLen =
      activeClue.word.length >= 15 ? 'xlong' : activeClue.word.length >= 10 ? 'long' : 'normal';
    bubble = (
      <>
        <span className="clue-word" data-len={clueLen} title={activeClue.word}>
          {activeClue.word}
        </span>
        <span className="clue-num" data-team={activeClue.team}>
          {formatClueCount(activeClue.count)}
        </span>
        {meta.guessesRemaining === UNLIMITED_GUESSES ? (
          <span className="clue-unlimited-tag">UNLIMITED</span>
        ) : (
          total > 0 &&
          total <= 10 && (
            <span className="clue-pips" aria-label={`${meta.guessesRemaining} guesses left`}>
              {Array.from({ length: total }, (_, i) => (
                <span key={i} className="clue-pip" data-used={i < used} />
              ))}
            </span>
          )
        )}
      </>
    );
  } else if (!isFinished) {
    bubble = (
      <span className="clue-status">
        {teamName(turnTeam)} Spymaster is thinking
        <span className="thinking-dots" aria-hidden="true">
          <span>.</span>
          <span>.</span>
          <span>.</span>
        </span>
      </span>
    );
  } else {
    bubble = <span className="clue-status">Mission complete — full keycard revealed</span>;
  }

  const canUseNotepad = !isSpymaster && !isFinished;
  const hasNotepadMarks = sketchStrokes.length > 0 || notepadNotes.trim().length > 0;

  const handleAddStroke = (stroke: SketchStroke) => {
    setSketchStrokes((prev) => [...prev, stroke]);
    setRedoStrokes([]);
  };

  const handleUndoStroke = () => {
    setSketchStrokes((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1]!;
      setRedoStrokes((r) => [...r, last]);
      return prev.slice(0, -1);
    });
  };

  const handleRedoStroke = () => {
    setRedoStrokes((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1]!;
      setSketchStrokes((s) => [...s, last]);
      return prev.slice(0, -1);
    });
  };

  const handleClearStrokes = () => {
    setSketchStrokes([]);
    setRedoStrokes([]);
  };

  return (
    <div className="gs" data-turn={tone} data-shake={shake} data-notepad={canUseNotepad && notepadOpen}>
      {/* Decorative corner Spymaster figures */}
      <div className="gs-figure" data-side="left" data-active={tone === 'blue'} aria-hidden="true">
        <img src={getSpymasterArt('blue')} alt="" draggable={false} />
      </div>
      <div className="gs-figure" data-side="right" data-active={tone === 'red'} aria-hidden="true">
        <img src={getSpymasterArt('red')} alt="" draggable={false} />
      </div>

      {/* Top bar */}
      <header className="gs-top">
        <div className="gs-top-left">
          <button
            type="button"
            className="round-btn"
            data-variant="light"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu, clue log and roster"
          >
            <Menu aria-hidden="true" />
          </button>
          <button type="button" className="gs-code" onClick={onOpenShare} title="Invite friends">
            {meta.code}
          </button>
          <span
            className="series-badge"
            title={publicState.series.length === 0 ? 'Endless series' : `Best of ${publicState.series.length}`}
          >
            <b data-team="blue">{publicState.series.blueWins}</b>
            <span>–</span>
            <b data-team="red">{publicState.series.redWins}</b>
            <small>{publicState.series.length === 0 ? '∞' : `BO${publicState.series.length}`}</small>
          </span>
          <ClueDropdown
            clues={publicState.clues}
            open={cluesOpen}
            onToggle={() => setCluesOpen((o) => !o)}
            onClose={() => setCluesOpen(false)}
          />
        </div>

        <div className="gs-banner">
          <h1 key={`${turnKey}:${meta.phase}:${meta.status}`}>{banner}</h1>
        </div>

        <div className="gs-top-spacer" aria-hidden="true" />
      </header>

      {/* Vertical top-right action rail */}
      <aside className="gs-rail" aria-label="Game controls">
        <button
          type="button"
          className="round-btn"
          data-variant="light"
          data-sfx="none"
          onClick={toggleMuted}
          aria-pressed={muted}
          aria-label={muted ? 'Turn sound on' : 'Mute sound'}
          title={muted ? 'Sound off' : 'Sound on'}
        >
          {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
        </button>
        {isSpymaster && !isFinished && (
          <button
            type="button"
            className="round-btn"
            data-variant="light"
            onClick={() => setPeekShield((p) => !p)}
            aria-pressed={peekShield}
            aria-label={peekShield ? 'Show keycard colors' : 'Hide keycard colors (peek shield)'}
            title={peekShield ? 'Show keycard' : 'Peek shield'}
          >
            {peekShield ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
          </button>
        )}
        {canUseNotepad && (
          <button
            type="button"
            className="round-btn notepad-rail-btn"
            data-variant={notepadOpen ? 'gold' : 'light'}
            data-has-marks={hasNotepadMarks}
            onClick={() => setNotepadOpen((o) => !o)}
            aria-pressed={notepadOpen}
            aria-label={notepadOpen ? 'Close operative notepad' : 'Open operative notepad to mark clues'}
            title={notepadOpen ? 'Done drawing' : 'Operative notepad & board marker'}
          >
            <Pencil aria-hidden="true" />
          </button>
        )}
        {!isFinished && (
          <button
            type="button"
            className="round-btn"
            data-variant="gold"
            onClick={onOpenReroll}
            disabled={busy || Boolean(rerollRequest)}
            aria-label="Request new words (both Spymasters must agree)"
            title="Refresh words"
          >
            <RefreshCw aria-hidden="true" />
          </button>
        )}
        <button type="button" className="round-btn" onClick={onLeave} aria-label="Leave room" title="Leave">
          <X aria-hidden="true" />
        </button>
      </aside>

      {/* Main: teams + board */}
      <div className="gs-main">
        <TeamPanel
          team="blue"
          side={TEAM_SIDE.blue}
          players={players}
          remaining={scores.blueRemaining}
          isActive={!isFinished ? meta.currentTurn === 'blue' : meta.winner === 'blue'}
          phase={meta.phase}
          currentUid={currentPlayer.uid}
        />

        <div className="gs-center">
          {rerollRequest && !isFinished && (
            <div className="gs-float" role="status">
              <div>
                <div className="gs-float-title">New words requested by {rerollRequest.requestedByName}</div>
                <div className="gs-float-sub">
                  {rerollRequest.packIds.map((id) => getPackName(id)).join(' · ')}
                </div>
                <div className="approval-row">
                  <span className="approval-pill" data-approved={rerollRequest.blueApproved}>
                    Blue {rerollRequest.blueApproved ? '✓' : '…'}
                  </span>
                  <span className="approval-pill" data-approved={rerollRequest.redApproved}>
                    Red {rerollRequest.redApproved ? '✓' : '…'}
                  </span>
                </div>
              </div>
              {isSpymaster && (
                <div className="gs-actions">
                  {canApproveReroll && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busy}
                      onClick={() => void onRespondReroll(true)}
                    >
                      <Check size={14} aria-hidden="true" />
                      Approve
                    </button>
                  )}
                  <button type="button" className="btn btn-sm" disabled={busy} onClick={() => void onRespondReroll(false)}>
                    Decline
                  </button>
                </div>
              )}
            </div>
          )}

          <section className="gs-board" aria-label="5 by 5 word board">
            {words.map((word, index) => {
              const revealedColor = revealed[String(index)] ?? null;
              const keycardColor = secretState?.keycard[index] ?? null;
              const cardVotes = votes[String(index)] ?? {};
              const voters = Object.keys(cardVotes)
                .filter((uid) => cardVotes[uid])
                .map((uid) => players[uid])
                .filter((p): p is Player => Boolean(p));

              return (
                <WordCard
                  key={`${meta.boardVersion}_${index}_${word}`}
                  index={index}
                  word={word}
                  revealedColor={revealedColor}
                  keycardColor={keycardColor}
                  showKeycard={showKeycard}
                  voters={voters}
                  isSelected={effectiveSelected === index}
                  showTapAgain={effectiveSelected === index && canGuess && !pendingGuess}
                  isPending={pendingGuess?.cardIndex === index}
                  canInteract={canGuess && !pendingGuess && !notepadOpen}
                  onSelect={handleCardSelect}
                  onLongPress={notepadOpen ? undefined : (w) => setLookupWord(w)}
                />
              );
            })}
          </section>

          {canUseNotepad && (notepadOpen || sketchStrokes.length > 0) && (
            <BoardSketchCanvas
              active={notepadOpen}
              strokes={sketchStrokes}
              color={sketchColor}
              eraser={sketchEraser}
              onAddStroke={handleAddStroke}
            />
          )}
        </div>

        <TeamPanel
          team="red"
          side={TEAM_SIDE.red}
          players={players}
          remaining={scores.redRemaining}
          isActive={!isFinished ? meta.currentTurn === 'red' : meta.winner === 'red'}
          phase={meta.phase}
          currentUid={currentPlayer.uid}
        />
      </div>

      {/* Bottom: clue bubble + actions */}
      <footer className="gs-bottom">
        <div className="gs-bottom-side" data-side="left">
          {currentPlayer.team !== 'spectator' && <ReactionBar onSend={onSendReaction} />}
        </div>
        <div className="gs-bottom-center">
          <div
            className="clue-bubble"
            data-tail={TEAM_SIDE[turnTeam]}
            data-form={canGiveClue}
            key={`${turnKey}:${meta.phase}:${pendingGuess ? 'p' : 'n'}`}
          >
            {bubble}
          </div>

          {canGuess && (
            <div className="gs-actions">
              <button
                type="button"
                className="btn"
                disabled={busy || Boolean(pendingGuess) || meta.guessesMadeThisTurn < 1}
                onClick={() => void onEndTurn()}
                title={meta.guessesMadeThisTurn < 1 ? 'Make at least 1 guess first' : 'Pass to the other team'}
              >
                <Flag size={16} aria-hidden="true" />
                End Turn
              </button>
              <button
                type="button"
                className={`btn ${turnTeam === 'red' ? 'btn-red' : 'btn-blue'}`}
                data-sfx="none"
                disabled={busy || Boolean(pendingGuess) || effectiveSelected === null}
                onClick={() => void handleLock()}
              >
                <Lock size={16} aria-hidden="true" />
                {effectiveSelected !== null ? 'Flip it!' : 'Tap a card'}
              </button>
            </div>
          )}
        </div>
      </footer>

      {canUseNotepad && notepadOpen && (
        <>
          <NotepadToolbar
            color={sketchColor}
            eraser={sketchEraser}
            canUndo={sketchStrokes.length > 0}
            canRedo={redoStrokes.length > 0}
            hasStrokes={sketchStrokes.length > 0}
            onSelectColor={(hex) => {
              setSketchColor(hex);
              setSketchEraser(false);
            }}
            onSelectEraser={() => setSketchEraser(true)}
            onUndo={handleUndoStroke}
            onRedo={handleRedoStroke}
            onClear={handleClearStrokes}
            onClose={() => setNotepadOpen(false)}
          />
          <NotepadNotesPane notes={notepadNotes} onChange={setNotepadNotes} />
        </>
      )}

      {lookupWord && (
        <CardLookupPopover
          word={lookupWord}
          packIds={meta.packIds}
          onClose={() => setLookupWord(null)}
        />
      )}

      <ReactionLayer reactions={publicState.reactions} players={players} />

      {/* Turn ribbon */}
      {announce && (
        <div className="turn-ribbon" key={announce.key} aria-live="polite">
          <div className="turn-ribbon-band" data-team={announce.team}>
            <span className="turn-ribbon-title">{announce.title}</span>
            <span className="turn-ribbon-sub">{announce.sub}</span>
          </div>
        </div>
      )}

      {shake && <div className="assassin-flash" aria-hidden="true" />}

      {/* Victory */}
      {showVictory && isFinished && meta.winner && (
        <div className="victory-overlay" role="dialog" aria-modal="true" aria-labelledby="victory-title">
          {Array.from({ length: 28 }, (_, i) => (
            <span
              key={i}
              className="confetti"
              aria-hidden="true"
              style={
                {
                  left: `${(i * 37) % 100}%`,
                  background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                  animationDelay: `${((i * 0.23) % 3).toFixed(2)}s`,
                  animationDuration: `${2.6 + ((i * 0.31) % 1.8)}s`,
                } as CSSProperties
              }
            />
          ))}
          <div className="victory-card" data-team={meta.winner}>
            <div className="victory-avatar">
              <img src={getSpymasterArt(meta.winner)} alt="" />
            </div>
            <Trophy size={28} color="#c99200" aria-hidden="true" />
            <h2 id="victory-title" className="victory-title">
              {teamName(meta.winner)} WINS!
            </h2>
            <p className="victory-reason">
              {meta.winReason === 'assassin'
                ? 'The Assassin was contacted — mission over instantly!'
                : 'Every field agent has been found. Flawless!'}
            </p>
            <SeriesStatus series={publicState.series} />
            <RecapList clues={publicState.clues} />
            <div className="victory-actions">
              {(isSpymaster || meta.hostUid === currentPlayer.uid) && (
                <>
                  <button type="button" className="btn btn-primary btn-lg" disabled={busy} onClick={() => void onStartRematch()}>
                    <RefreshCw size={18} aria-hidden="true" />
                    {getSeriesWinner(publicState.series) ? 'New Series' : 'Next Game'}
                  </button>
                  <button type="button" className="btn btn-lg" disabled={busy} onClick={() => void onReturnToLobby()}>
                    <RotateCcw size={18} aria-hidden="true" />
                    Lobby
                  </button>
                </>
              )}
              <button type="button" className="btn btn-lg" onClick={() => setShowVictory(false)}>
                <Eye size={18} aria-hidden="true" />
                View Board
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Menu drawer */}
      {menuOpen && (
        <div className="drawer-backdrop" role="dialog" aria-modal="true" aria-label="Game menu" onClick={() => setMenuOpen(false)}>
          <div className="drawer-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Mission Intel</h2>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setMenuOpen(false)} aria-label="Close menu">
                <X size={20} />
              </button>
            </div>
            <div className="menu-actions">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenShare();
                }}
              >
                <QrCode size={15} aria-hidden="true" />
                Invite
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={isFinished || Boolean(rerollRequest)}
                onClick={() => {
                  setMenuOpen(false);
                  onOpenReroll();
                }}
              >
                <RefreshCw size={15} aria-hidden="true" />
                New Words
              </button>
              {supportsFullscreen() && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setMenuOpen(false);
                    void enterLandscapeFullscreen();
                  }}
                >
                  <Maximize2 size={15} aria-hidden="true" />
                  Fullscreen
                </button>
              )}
              <button
                type="button"
                className="btn btn-sm"
                data-sfx="none"
                onClick={toggleMuted}
              >
                {muted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
                {muted ? 'Sound Off' : 'Sound On'}
              </button>
              <button
                type="button"
                className="btn btn-sm btn-red"
                onClick={() => {
                  setMenuOpen(false);
                  onLeave();
                }}
              >
                <LogOut size={15} aria-hidden="true" />
                Leave
              </button>
            </div>
            <ClueHistoryContent publicState={publicState} currentUid={currentPlayer.uid} />
          </div>
        </div>
      )}

      {/* Strict landscape lock overlay when held in portrait */}
      <div className="rotate-hint" role="dialog" aria-modal="true" aria-label="Rotate your phone to landscape">
        <div className="rotate-phone" aria-hidden="true" />
        <h2>Rotate to Landscape</h2>
        <p>CODEWORD is locked to landscape mode during a match so all 25 cards and both teams stay clear.</p>
        {supportsFullscreen() && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => void enterLandscapeFullscreen()}
          >
            <Maximize2 size={15} aria-hidden="true" />
            Lock Landscape Mode
          </button>
        )}
      </div>
    </div>
  );
}

function SeriesStatus({ series }: { series: SeriesState }) {
  const champion = getSeriesWinner(series);
  return (
    <div className="series-status" data-champion={champion ?? undefined}>
      <span className="series-label">
        {series.length === 0 ? 'SERIES SCORE' : `BEST OF ${series.length}`}
      </span>
      <span className="series-score">
        <b data-team="blue">BLUE {series.blueWins}</b>
        <span>–</span>
        <b data-team="red">{series.redWins} RED</b>
      </span>
      {champion && <span className="series-champion">🏆 {teamName(champion)} WINS THE SERIES!</span>}
    </div>
  );
}

function RecapList({ clues }: { clues: Record<string, ClueEntry> }) {
  const recap = computeRecap(clues);
  const rows: { icon: string; label: string; value: string }[] = [];
  if (recap.bestClue) {
    rows.push({
      icon: '🎯',
      label: 'Best clue',
      value: `${recap.bestClue.word} ${formatClueCount(recap.bestClue.count)} by ${recap.bestClue.byName} (${recap.bestClue.hits} hit${recap.bestClue.hits === 1 ? '' : 's'})`,
    });
  }
  if (recap.mvp) {
    rows.push({ icon: '⭐', label: 'MVP guesser', value: `${recap.mvp.name} · ${recap.mvp.hits} correct` });
  }
  if (recap.assassinVictim) {
    rows.push({ icon: '💀', label: 'Met the Assassin', value: recap.assassinVictim });
  }
  if (recap.oops) {
    rows.push({ icon: '😅', label: 'Oops award', value: `${recap.oops.name} · ${recap.oops.misses} miss${recap.oops.misses === 1 ? '' : 'es'}` });
  }
  if (rows.length === 0) return null;
  return (
    <ul className="recap-list" aria-label="Game recap">
      {rows.map((r) => (
        <li key={r.label}>
          <span className="recap-icon" aria-hidden="true">
            {r.icon}
          </span>
          <span className="recap-label">{r.label}</span>
          <span className="recap-value">{r.value}</span>
        </li>
      ))}
    </ul>
  );
}
