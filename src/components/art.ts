import type { CardColor, Team } from '../engine/types';
import { AVATAR_IDS, sanitizeAvatar } from '../engine/extras';

const base = import.meta.env.BASE_URL;

export function getAvatarArt(id: string | null | undefined): string | null {
  const clean = sanitizeAvatar(id);
  return clean ? `${base}avatars/${clean}.jpg` : null;
}

export const AVATAR_CHOICES: readonly { id: string; src: string }[] = AVATAR_IDS.map((id) => ({
  id,
  src: `${base}avatars/${id}.jpg`,
}));

const CARD_ART: Record<CardColor, readonly string[]> = {
  red: [`${base}art/agent-red-1.jpg`, `${base}art/agent-red-2.jpg`],
  blue: [`${base}art/agent-blue-1.jpg`, `${base}art/agent-blue-2.jpg`],
  neutral: [`${base}art/bystander-1.jpg`, `${base}art/bystander-2.jpg`],
  assassin: [`${base}art/assassin.jpg`],
};

const SPYMASTER_ART: Record<Team, string> = {
  red: `${base}art/spymaster-red.jpg`,
  blue: `${base}art/spymaster-blue.jpg`,
};

export function getCardArt(color: CardColor, index: number): string {
  const list = CARD_ART[color];
  return list[index % list.length] ?? list[0]!;
}

export function getSpymasterArt(team: Team): string {
  return SPYMASTER_ART[team];
}

export const SHOWCASE_ART: readonly string[] = [
  CARD_ART.red[0]!,
  CARD_ART.blue[0]!,
  CARD_ART.neutral[1]!,
  CARD_ART.blue[1]!,
];

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]!.charAt(0)}${parts[1]!.charAt(0)}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase();
}
