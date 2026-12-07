import { useState, type FormEvent } from 'react';
import { Download, FlaskConical, KeyRound, PlusCircle, Radio, Volume2, VolumeX, Wifi } from 'lucide-react';
import { useSfxMuted } from '../audio/useSfx';
import { AvatarPicker } from '../components/AvatarPicker';
import { StageBackground } from '../components/StageBackground';
import { SHOWCASE_ART } from '../components/art';
import { validateDisplayName, validateRoomCode } from '../engine/rules';
import type { PackId } from '../engine/types';
import { ALL_PACK_IDS, WORD_PACKS } from '../engine/words';
import type { TransportMode } from '../transport/types';

interface HomePageProps {
  defaultName: string;
  avatar: string | null;
  onAvatarChange: (id: string) => void;
  transportMode: TransportMode;
  isInstalled: boolean;
  onOpenInstall: () => void;
  onCreateRoom: (name: string, packIds: PackId[]) => Promise<void>;
  onJoinRoom: (code: string, name: string) => Promise<void>;
  onStartSolo: (name: string, packIds: PackId[]) => void;
}

export function HomePage({
  defaultName,
  avatar,
  onAvatarChange,
  transportMode,
  isInstalled,
  onOpenInstall,
  onCreateRoom,
  onJoinRoom,
  onStartSolo,
}: HomePageProps) {
  const [name, setName] = useState(defaultName);
  const [joinCode, setJoinCode] = useState('');
  const [selectedPacks, setSelectedPacks] = useState<PackId[]>(['pop_culture']);
  const [busyAction, setBusyAction] = useState<'create' | 'join' | null>(null);
  const busy = busyAction !== null;
  const [error, setError] = useState<string | null>(null);
  const [muted, toggleMuted] = useSfxMuted();

  const togglePack = (id: PackId) => {
    setSelectedPacks((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((p) => p !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    const check = validateDisplayName(name);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    setBusyAction('create');
    try {
      await onCreateRoom(check.value, selectedPacks);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create room.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleJoin = async (event: FormEvent) => {
    event.preventDefault();
    const nameCheck = validateDisplayName(name);
    if (!nameCheck.ok) {
      setError(nameCheck.error);
      return;
    }
    const codeCheck = validateRoomCode(joinCode);
    if (!codeCheck.ok) {
      setError(codeCheck.error);
      return;
    }
    setError(null);
    setBusyAction('join');
    try {
      await onJoinRoom(codeCheck.value, nameCheck.value);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join room.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <>
      <StageBackground tone="neutral" />
      <main className="home-container">
        <header className="home-topbar">
          <span className="mode-badge" data-mode={transportMode}>
            {transportMode === 'firebase' ? <Wifi size={14} /> : <Radio size={14} />}
            {transportMode === 'firebase' ? 'Online' : 'Local Demo'}
          </span>
          <div className="topbar-actions">
            <button
              type="button"
              className="round-btn"
              data-variant="light"
              data-sfx="none"
              onClick={toggleMuted}
              aria-pressed={muted}
              aria-label={muted ? 'Turn sound on' : 'Mute sound'}
            >
              {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
            </button>
            {!isInstalled && (
              <button type="button" className="btn btn-sm" onClick={onOpenInstall}>
                <Download size={15} aria-hidden="true" />
                Install App
              </button>
            )}
          </div>
        </header>

        <section className="logo-block">
          <h1 className="logo-word">
            <span className="logo-blue">CODE</span>
            <span className="logo-red">WORD</span>
          </h1>
          <div className="logo-tagline">2 SPYMASTERS · 25 WORDS · 1 ASSASSIN</div>
          <div className="logo-cards" aria-hidden="true">
            {SHOWCASE_ART.map((src) => (
              <div key={src} className="logo-card">
                <img src={src} alt="" draggable={false} />
              </div>
            ))}
          </div>
        </section>

        {transportMode === 'local' && (
          <div className="info-banner">
            <Radio size={18} aria-hidden="true" />
            <span>
              <strong>Local demo mode:</strong> rooms sync between tabs in this browser. Open the invite link in more
              tabs to test a full game, or connect your free Firebase project (see <code>README.md</code>) to play
              online with friends.
            </span>
          </div>
        )}

        <section className="dossier-card">
          <label htmlFor="agent-name-input" className="section-label">
            Your Codename
          </label>
          <input
            id="agent-name-input"
            type="text"
            className="input"
            placeholder="e.g., Agent Nova"
            value={name}
            maxLength={20}
            autoComplete="nickname"
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
          />
          <span className="section-label avatar-label">Pick your agent</span>
          <AvatarPicker value={avatar} onChange={onAvatarChange} compact />
        </section>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        <div className="home-grid">
          <section className="dossier-card">
            <h2 className="card-heading">
              <PlusCircle size={22} aria-hidden="true" />
              Host a Game
            </h2>
            <p className="card-sub">Pick your word packs, then share the code with friends.</p>

            <form className="form-stack" onSubmit={(e) => void handleCreate(e)}>
              <div className="pack-grid">
                {ALL_PACK_IDS.map((id) => {
                  const info = WORD_PACKS[id];
                  const isSelected = selectedPacks.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      className="pack-chip"
                      data-selected={isSelected}
                      onClick={() => togglePack(id)}
                      aria-pressed={isSelected}
                    >
                      <span className="pack-chip-title">
                        <span>{id === 'pop_culture' ? '🍿 ' : ''}{info.name}</span>
                        <span className="pack-chip-count">{info.words.length}</span>
                      </span>
                      <span className="pack-chip-desc">{info.tagline}</span>
                    </button>
                  );
                })}
              </div>

              <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
                <PlusCircle size={18} aria-hidden="true" />
                {busyAction === 'create' ? 'Creating…' : 'CREATE ROOM'}
              </button>

              <button
                type="button"
                className="btn btn-sm"
                disabled={busy}
                onClick={() => onStartSolo(name.trim() || 'Agent', selectedPacks)}
              >
                <FlaskConical size={15} aria-hidden="true" />
                Solo Test Mode (No Players Needed)
              </button>
            </form>
          </section>

          <section className="dossier-card">
            <h2 className="card-heading">
              <KeyRound size={22} aria-hidden="true" />
              Join Friends
            </h2>
            <p className="card-sub">Enter the 6-character room code, or just open their invite link.</p>

            <form className="form-stack" onSubmit={(e) => void handleJoin(e)}>
              <label htmlFor="join-code-input" className="sr-only">
                6-character room code
              </label>
              <input
                id="join-code-input"
                type="text"
                className="input input-mono"
                placeholder="K7M9P2"
                value={joinCode}
                maxLength={6}
                autoCapitalize="characters"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => {
                  const cleaned = e.target.value
                    .replace(/[^A-Za-z0-9]/g, '')
                    .toUpperCase()
                    .slice(0, 6);
                  setJoinCode(cleaned);
                  if (error) setError(null);
                }}
              />

              <button type="submit" className="btn btn-blue btn-lg" disabled={busy}>
                <KeyRound size={18} aria-hidden="true" />
                {busyAction === 'join' ? 'Joining…' : 'JOIN ROOM'}
              </button>
            </form>
          </section>
        </div>
      </main>
    </>
  );
}
