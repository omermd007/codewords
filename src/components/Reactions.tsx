import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { play } from '../audio/sfx';
import { REACTIONS, getReaction, type ReactionDef } from '../engine/extras';
import type { Player, Reaction, Team } from '../engine/types';
import { getAvatarArt, getInitials } from './art';

const COOLDOWN_MS = 1500;
const SHOW_MS = 3400;

interface ReactionBarProps {
  onSend: (reactionId: string) => Promise<void>;
}

export function ReactionBar({ onSend }: ReactionBarProps) {
  const [open, setOpen] = useState(false);
  const lastSent = useRef(0);

  const send = (def: ReactionDef) => {
    const now = Date.now();
    if (now - lastSent.current < COOLDOWN_MS) {
      play('error');
      return;
    }
    lastSent.current = now;
    setOpen(false);
    void onSend(def.id);
  };

  const emojis = REACTIONS.filter((r) => r.kind === 'emoji');
  const phrases = REACTIONS.filter((r) => r.kind === 'text');

  return (
    <div className="reaction-bar">
      <button
        type="button"
        className="round-btn"
        data-variant="gold"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Send a reaction"
        title="React"
      >
        {open ? <X aria-hidden="true" /> : <MessageCircle aria-hidden="true" />}
      </button>
      {open && (
        <div className="reaction-pop" role="menu" aria-label="Reactions">
          <div className="reaction-emojis">
            {emojis.map((r) => (
              <button
                key={r.id}
                type="button"
                role="menuitem"
                className="reaction-emoji"
                data-sfx="none"
                onClick={() => send(r)}
                aria-label={`React ${r.label}`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <div className="reaction-phrases">
            {phrases.map((r) => (
              <button
                key={r.id}
                type="button"
                role="menuitem"
                className="reaction-phrase"
                data-sfx="none"
                onClick={() => send(r)}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface FloatingReaction {
  key: string;
  def: ReactionDef;
  player: Player;
  side: 'left' | 'right' | 'center';
  offset: number;
}

interface ReactionLayerProps {
  reactions: Record<string, Reaction>;
  players: Record<string, Player>;
}

const TEAM_SIDE: Record<Team, 'left' | 'right'> = { blue: 'left', red: 'right' };

export function ReactionLayer({ reactions, players }: ReactionLayerProps) {
  const [items, setItems] = useState<FloatingReaction[]>([]);
  // Seed with existing reactions so stale ones don't replay on mount.
  const seen = useRef<Record<string, string>>(
    Object.fromEntries(Object.entries(reactions).map(([uid, r]) => [uid, r.id])),
  );
  const counter = useRef(0);

  useEffect(() => {
    const fresh: FloatingReaction[] = [];
    for (const [uid, r] of Object.entries(reactions)) {
      if (!r || seen.current[uid] === r.id) continue;
      seen.current[uid] = r.id;
      const def = getReaction(r.value);
      const player = players[uid];
      if (!def || !player) continue;
      counter.current += 1;
      const side = player.team === 'spectator' ? 'center' : TEAM_SIDE[player.team];
      fresh.push({ key: `${r.id}_${counter.current}`, def, player, side, offset: (counter.current * 37) % 60 });
    }
    if (fresh.length === 0) return;
    play('pop');
    setItems((prev) => [...prev.slice(-8), ...fresh]);
    const keys = new Set(fresh.map((f) => f.key));
    const timer = window.setTimeout(() => setItems((prev) => prev.filter((i) => !keys.has(i.key))), SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [reactions, players]);

  return (
    <div className="reaction-layer" aria-live="polite">
      {items.map((item) => {
        const src = getAvatarArt(item.player.avatar);
        return (
          <div
            key={item.key}
            className="reaction-float"
            data-kind={item.def.kind}
            data-side={item.side}
            data-team={item.player.team}
            style={{ '--offset': `${item.offset}px` } as CSSProperties}
          >
            {item.def.kind === 'emoji' ? (
              <>
                <span className="reaction-float-emoji">{item.def.label}</span>
                <span className="reaction-float-name">{item.player.name}</span>
              </>
            ) : (
              <>
                <span className="reaction-float-avatar" data-team={item.player.team}>
                  {src ? <img src={src} alt="" /> : getInitials(item.player.name)}
                </span>
                <span className="reaction-float-text">
                  <strong>{item.player.name}</strong>
                  {item.def.label}
                </span>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
