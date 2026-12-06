import { useEffect, useRef, useState } from 'react';
import { getTeamPlayers } from '../engine/rules';
import type { Player, Team, TurnPhase } from '../engine/types';
import { Avatar } from './Avatar';

interface TeamPanelProps {
  team: Team;
  side: 'left' | 'right';
  players: Record<string, Player>;
  remaining: number;
  isActive: boolean;
  phase: TurnPhase;
  currentUid: string;
}

export function TeamPanel({ team, side, players, remaining, isActive, phase, currentUid }: TeamPanelProps) {
  const { spymaster, operatives } = getTeamPlayers(players, team);
  const [bump, setBump] = useState(false);
  const prevRemaining = useRef(remaining);

  useEffect(() => {
    if (prevRemaining.current !== remaining) {
      prevRemaining.current = remaining;
      setBump(true);
      const timer = window.setTimeout(() => setBump(false), 750);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [remaining]);

  const label = team === 'red' ? 'Red' : 'Blue';

  return (
    <section
      className="tp"
      data-team={team}
      data-side={side}
      data-active={isActive}
      aria-label={`${label} team, ${remaining} agents left`}
    >
      <div className="tp-sm">
        <Avatar
          player={spymaster}
          team={team}
          size="lg"
          useSpymasterArt
          isMe={spymaster?.uid === currentUid}
          pulse={isActive && phase === 'clue'}
        />
        <span className="tp-name">{spymaster ? spymaster.name : 'Open seat'}</span>
        <span className="tp-tag">SPYMASTER</span>
      </div>

      <div className="tp-score-wrap">
        <span className="tp-score" data-bump={bump}>
          {remaining}
        </span>
        <span className="tp-label">AGENTS LEFT</span>
      </div>

      <div className="tp-ops" aria-label={`${label} operatives`}>
        {operatives.length === 0 ? (
          <span className="tp-empty">No operatives</span>
        ) : (
          operatives.map((op) => (
            <span key={op.uid} className="tp-op">
              <Avatar
                player={op}
                team={team}
                size="sm"
                isMe={op.uid === currentUid}
                pulse={isActive && phase === 'guess'}
              />
              <span className="tp-op-name">{op.name}</span>
            </span>
          ))
        )}
      </div>
    </section>
  );
}
