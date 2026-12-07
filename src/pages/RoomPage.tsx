import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { LogOut, QrCode } from 'lucide-react';
import { play } from '../audio/sfx';
import { AvatarPicker, AvatarPickerModal } from '../components/AvatarPicker';
import { getSeriesWinner } from '../engine/extras';
import { ConfirmModal } from '../components/ConfirmModal';
import { GameBoardView } from '../components/GameBoardView';
import { LobbyView } from '../components/LobbyView';
import { RerollModal } from '../components/RerollModal';
import { ShareRoomModal } from '../components/ShareRoomModal';
import { StageBackground, type StageTone } from '../components/StageBackground';
import { validateDisplayName } from '../engine/rules';
import type { PackId, Role, RoomSnapshot, SeatTeam } from '../engine/types';
import type { RoomTransport } from '../transport/types';

interface RoomPageProps {
  code: string;
  transport: RoomTransport;
  savedName: string;
  savedAvatar: string | null;
  onSaveName: (name: string) => void;
  onSaveAvatar: (avatar: string) => void;
  onExitHome: () => void;
}

export function RoomPage({
  code,
  transport,
  savedName,
  savedAvatar,
  onSaveName,
  onSaveAvatar,
  onExitHome,
}: RoomPageProps) {
  const [uid, setUid] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<RoomSnapshot>({ publicState: null, secretState: null });
  const [loading, setLoading] = useState(true);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [connectAttempt, setConnectAttempt] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [joinName, setJoinName] = useState(savedName);
  const [joinAvatar, setJoinAvatar] = useState<string | null>(savedAvatar);
  const [joinError, setJoinError] = useState<string | null>(null);

  const [shareOpen, setShareOpen] = useState(false);
  const [rerollOpen, setRerollOpen] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);

  const resolvingKeyRef = useRef<string | null>(null);
  const fulfillingStartRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  useEffect(() => {
    let active = true;
    let settled = false;
    let unsub: (() => void) | null = null;

    setLoading(true);
    setRoomError(null);

    const connectTimer = window.setTimeout(() => {
      if (!active || settled) return;
      settled = true;
      unsub?.();
      setRoomError(
        'Timed out connecting to room. Check your internet, disable any VPN/ad-blocker, or open this link in Chrome.',
      );
      setLoading(false);
    }, 14000);

    void transport
      .ensureAuth()
      .then((user) => {
        if (!active || settled) return;
        setUid(user.uid);
        unsub = transport.subscribeRoom(
          code,
          user.uid,
          (nextSnap) => {
            if (!active) return;
            settled = true;
            window.clearTimeout(connectTimer);
            setSnapshot(nextSnap);
            setLoading(false);
          },
          (errMsg) => {
            if (!active) return;
            settled = true;
            window.clearTimeout(connectTimer);
            setRoomError(errMsg);
            setLoading(false);
          },
        );
      })
      .catch((err: unknown) => {
        if (!active || settled) return;
        settled = true;
        window.clearTimeout(connectTimer);
        setRoomError(err instanceof Error ? err.message : 'Unable to connect to room.');
        setLoading(false);
      });

    return () => {
      active = false;
      window.clearTimeout(connectTimer);
      unsub?.();
    };
  }, [code, connectAttempt, transport]);

  const publicState = snapshot.publicState;
  const secretState = snapshot.secretState;
  const currentPlayer = uid && publicState ? publicState.players[uid] ?? null : null;

  // Automatic Spymaster resolver for locked Operative guesses (Spark-compatible anti-cheat)
  useEffect(() => {
    if (!uid || !publicState || !secretState || !currentPlayer) return;
    if (currentPlayer.role !== 'spymaster') return;
    const pending = publicState.pendingGuess;
    if (!pending) {
      resolvingKeyRef.current = null;
      return;
    }
    const key = `${publicState.meta.boardVersion}_${pending.cardIndex}_${pending.timestamp}`;
    if (resolvingKeyRef.current === key) return;
    resolvingKeyRef.current = key;

    void transport.resolvePendingGuess(code, uid).catch(() => {
      resolvingKeyRef.current = null;
    });
  }, [code, currentPlayer, publicState, secretState, transport, uid]);

  // Automatic Spymaster board deal when an Operative Host requests start
  useEffect(() => {
    if (!uid || !publicState || !currentPlayer) return;
    if (currentPlayer.role !== 'spymaster') return;
    const reqAt = publicState.meta.startRequestedAt;
    if (!reqAt || publicState.meta.status === 'playing') {
      fulfillingStartRef.current = null;
      return;
    }
    if (fulfillingStartRef.current === reqAt) return;
    fulfillingStartRef.current = reqAt;

    void transport.fulfillStartRequest(code, uid).catch(() => {
      fulfillingStartRef.current = null;
    });
  }, [code, currentPlayer, publicState, transport, uid]);

  // Polite Screen Wake Lock during active matches to reduce mobile screen sleep interruptions
  useEffect(() => {
    if (publicState?.meta.status !== 'playing') return;
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;

    let sentinel: WakeLockSentinel | null = null;
    let released = false;

    const requestLock = async () => {
      try {
        sentinel = await navigator.wakeLock.request('screen');
        if (released) {
          await sentinel.release();
        }
      } catch {
        // Ignore if battery saver or browser declines wake lock
      }
    };

    void requestLock();
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !released) {
        void requestLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      released = true;
      document.removeEventListener('visibilitychange', onVisibility);
      void sentinel?.release();
    };
  }, [publicState?.meta.status]);

  // Lobby join chime when a new agent enters the room
  const playerCount = publicState ? Object.keys(publicState.players).length : 0;
  const prevPlayerCount = useRef(playerCount);
  useEffect(() => {
    if (playerCount > prevPlayerCount.current && prevPlayerCount.current > 0) play('join');
    prevPlayerCount.current = playerCount;
  }, [playerCount]);

  const runAction = async (fn: () => Promise<void>, successMessage?: string) => {
    setBusy(true);
    try {
      await fn();
      if (successMessage) showToast(successMessage);
    } catch (err) {
      play('error');
      showToast(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinViaLink = async (event: FormEvent) => {
    event.preventDefault();
    const check = validateDisplayName(joinName);
    if (!check.ok) {
      setJoinError(check.error);
      return;
    }
    setJoinError(null);
    setBusy(true);
    try {
      onSaveName(check.value);
      if (joinAvatar) onSaveAvatar(joinAvatar);
      const { uid: joinedUid } = await transport.joinRoom(code, check.value, joinAvatar);
      setUid(joinedUid);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Could not join room.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmLeave = async () => {
    setLeaveConfirmOpen(false);
    if (uid && currentPlayer) {
      try {
        await transport.leaveRoom(code, uid);
      } catch {
        // Proceed home regardless
      }
    }
    onExitHome();
  };

  let tone: StageTone = 'neutral';
  if (publicState?.meta.status === 'playing') {
    tone = publicState.meta.currentTurn;
  } else if (publicState?.meta.status === 'finished' && publicState.meta.winner) {
    tone = publicState.meta.winner;
  }

  const renderMessage = (title: string, body: ReactNode) => (
    <>
      <StageBackground tone="neutral" />
      <main className="home-container">
        <div className="dossier-card form-stack">
          <h1 className="card-heading">{title}</h1>
          {body}
        </div>
      </main>
    </>
  );

  if (loading) {
    return renderMessage(`Connecting to ${code}…`, <p className="card-sub">Syncing the mission board.</p>);
  }

  if (roomError) {
    return renderMessage(
      'Connection Issue',
      <>
        <div className="error-banner">{roomError}</div>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onExitHome}>
            Return Home
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setConnectAttempt((n) => n + 1)}
          >
            Try Again
          </button>
        </div>
      </>,
    );
  }

  if (!publicState) {
    return renderMessage(
      `Room ${code} Not Found`,
      <>
        <p className="card-sub">
          This code doesn&apos;t exist or has expired. Double-check the 6-character code or start a fresh lobby.
        </p>
        <div>
          <button type="button" className="btn btn-primary" onClick={onExitHome}>
            Back to Home
          </button>
        </div>
      </>,
    );
  }

  if (!currentPlayer) {
    return renderMessage(
      `Join Room ${code}`,
      <>
        <p className="card-sub">
          {Object.keys(publicState.players).length} agent(s) already inside. Pick your codename to jump in.
        </p>
        <form className="form-stack" onSubmit={(e) => void handleJoinViaLink(e)}>
          <input
            type="text"
            className="input"
            placeholder="e.g., Agent Nova"
            value={joinName}
            maxLength={20}
            autoFocus
            onChange={(e) => {
              setJoinName(e.target.value);
              if (joinError) setJoinError(null);
            }}
          />
          {joinError && <div className="error-banner">{joinError}</div>}
          <span className="section-label">Pick your agent</span>
          <AvatarPicker value={joinAvatar} onChange={setJoinAvatar} compact />
          <div className="modal-actions">
            <button type="button" className="btn" onClick={onExitHome}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Joining…' : 'Join Game'}
            </button>
          </div>
        </form>
      </>,
    );
  }

  const isLobby = publicState.meta.status === 'lobby';

  return (
    <>
      <StageBackground tone={tone} />

      {isLobby && (
        <header className="room-header">
          <div className="room-header-inner">
            <button
              type="button"
              className="room-code-pill"
              onClick={() => setShareOpen(true)}
              title="Share room link & QR code"
            >
              <QrCode size={17} />
              {code}
            </button>
            <div className="header-tools">
              <button
                type="button"
                className="round-btn"
                onClick={() => setLeaveConfirmOpen(true)}
                aria-label="Leave room"
                title="Leave room"
              >
                <LogOut aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      {isLobby ? (
        <LobbyView
          publicState={publicState}
          currentPlayer={currentPlayer}
          busy={busy}
          onUpdateSeat={(team: SeatTeam, role: Role) =>
            runAction(() => transport.updateSeat(code, currentPlayer.uid, team, role))
          }
          onUpdatePacks={(packIds: PackId[]) => runAction(() => transport.updatePacks(code, packIds))}
          onStartGame={() => runAction(() => transport.startGame(code, currentPlayer.uid))}
          onOpenShare={() => setShareOpen(true)}
          onOpenAvatar={() => setAvatarOpen(true)}
          onUpdateCustomWords={(words) => runAction(() => transport.updateCustomWords(code, words))}
          onUpdateSeriesLength={(length) => runAction(() => transport.updateSeriesLength(code, length))}
          onResetSeries={() => runAction(() => transport.resetSeries(code), 'Series reset.')}
        />
      ) : (
        <GameBoardView
          publicState={publicState}
          secretState={secretState}
          currentPlayer={currentPlayer}
          busy={busy}
          onSubmitClue={(word, count) => runAction(() => transport.submitClue(code, currentPlayer.uid, word, count))}
          onToggleVote={(cardIndex) => runAction(() => transport.toggleVote(code, currentPlayer.uid, cardIndex))}
          onLockGuess={(cardIndex) => runAction(() => transport.lockGuess(code, currentPlayer.uid, cardIndex))}
          onCancelPendingGuess={() => runAction(() => transport.cancelPendingGuess(code, currentPlayer.uid))}
          onResolvePendingGuess={() => runAction(() => transport.resolvePendingGuess(code, currentPlayer.uid))}
          onEndTurn={() => runAction(() => transport.endTurn(code, currentPlayer.uid))}
          onRespondReroll={(approve) =>
            runAction(
              () => transport.respondReroll(code, currentPlayer.uid, approve),
              approve ? 'Approval recorded.' : 'New words declined.',
            )
          }
          onStartRematch={() =>
            runAction(async () => {
              if (getSeriesWinner(publicState.series)) await transport.resetSeries(code);
              await transport.startGame(code, currentPlayer.uid);
            })
          }
          onReturnToLobby={() => runAction(() => transport.returnToLobby(code, currentPlayer.uid))}
          onOpenShare={() => setShareOpen(true)}
          onOpenReroll={() => setRerollOpen(true)}
          onLeave={() => setLeaveConfirmOpen(true)}
          onSendReaction={(reactionId) => transport.sendReaction(code, currentPlayer.uid, reactionId).catch(() => undefined)}
        />
      )}

      {avatarOpen && (
        <AvatarPickerModal
          value={currentPlayer.avatar ?? null}
          onPick={(id) => {
            onSaveAvatar(id);
            void runAction(() => transport.updateAvatar(code, currentPlayer.uid, id));
          }}
          onClose={() => setAvatarOpen(false)}
        />
      )}

      {shareOpen && <ShareRoomModal code={code} onClose={() => setShareOpen(false)} />}

      {rerollOpen && (
        <RerollModal
          currentPacks={publicState.meta.packIds}
          isSpymaster={currentPlayer.role === 'spymaster'}
          onConfirm={(packIds) =>
            runAction(
              () => transport.requestReroll(code, currentPlayer.uid, packIds),
              'Request sent to both Spymasters.',
            )
          }
          onClose={() => setRerollOpen(false)}
        />
      )}

      {leaveConfirmOpen && (
        <ConfirmModal
          title="Leave the Game?"
          description="You can rejoin anytime with the same room code or invite link while the room stays active."
          confirmLabel="Leave Room"
          onConfirm={() => void handleConfirmLeave()}
          onClose={() => setLeaveConfirmOpen(false)}
        />
      )}
    </>
  );
}
