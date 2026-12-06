import { UserRound } from 'lucide-react';
import type { Player, Team } from '../engine/types';
import { getAvatarArt, getInitials, getSpymasterArt } from './art';

interface AvatarProps {
  player: Player | null;
  team: Team;
  size: 'sm' | 'lg';
  isMe?: boolean;
  pulse?: boolean;
  useSpymasterArt?: boolean;
}

export function Avatar({ player, team, size, isMe = false, pulse = false, useSpymasterArt = false }: AvatarProps) {
  const chosen = getAvatarArt(player?.avatar);
  const src = chosen ?? (useSpymasterArt ? getSpymasterArt(team) : null);
  return (
    <span className="avatar-wrap" data-pulse={pulse}>
      <span
        className="avatar"
        data-size={size}
        data-team={team}
        data-me={isMe}
        data-empty={!player}
        title={player ? player.name : 'Open seat'}
      >
        {!player ? (
          <UserRound size={18} aria-hidden="true" />
        ) : src ? (
          <img src={src} alt="" draggable={false} data-portrait={chosen ? 'avatar' : 'figure'} />
        ) : (
          <span aria-hidden="true">{getInitials(player.name)}</span>
        )}
      </span>
      {player && <span className="avatar-dot" data-online={player.online} aria-hidden="true" />}
    </span>
  );
}

/** Small round avatar used in chips and lists. */
export function ChipAvatar({ player, team }: { player: Player; team: Team | 'spectator' }) {
  const src = getAvatarArt(player.avatar);
  return (
    <span className="chip-avatar" data-team={team}>
      {src ? <img src={src} alt="" draggable={false} /> : getInitials(player.name)}
    </span>
  );
}
