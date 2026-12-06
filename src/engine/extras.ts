import type { ClueEntry, SeriesLength, SeriesState, Team } from './types';

/* ------------------------------------------------------------------
 * Match series (best of 3 / 5 / endless)
 * ------------------------------------------------------------------ */

export const DEFAULT_SERIES: SeriesState = { redWins: 0, blueWins: 0, length: 3 };

export function sanitizeSeries(raw: unknown): SeriesState {
  const data = (raw ?? {}) as Partial<SeriesState>;
  const length: SeriesLength = data.length === 0 || data.length === 5 ? data.length : 3;
  const clamp = (n: unknown) => (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 99 ? n : 0);
  return { redWins: clamp(data.redWins), blueWins: clamp(data.blueWins), length };
}

export function getSeriesWinner(series: SeriesState): Team | null {
  if (series.length === 0) return null;
  const needed = Math.floor(series.length / 2) + 1;
  if (series.redWins >= needed) return 'red';
  if (series.blueWins >= needed) return 'blue';
  return null;
}

/**
 * Records a game win. If the previous series was already decided,
 * a fresh series is started with this win.
 */
export function applySeriesWin(series: SeriesState, winner: Team): SeriesState {
  const base = getSeriesWinner(series) ? { ...series, redWins: 0, blueWins: 0 } : series;
  return {
    ...base,
    redWins: base.redWins + (winner === 'red' ? 1 : 0),
    blueWins: base.blueWins + (winner === 'blue' ? 1 : 0),
  };
}

/* ------------------------------------------------------------------
 * End-of-game recap (derived from the clue log, no extra storage)
 * ------------------------------------------------------------------ */

export interface GameRecap {
  bestClue: { word: string; count: number; team: Team; byName: string; hits: number } | null;
  mvp: { name: string; team: Team; hits: number } | null;
  assassinVictim: string | null;
  oops: { name: string; misses: number } | null;
  totalClues: number;
}

export function computeRecap(clues: Record<string, ClueEntry> | undefined): GameRecap {
  const list = Object.values(clues ?? {});
  let bestClue: GameRecap['bestClue'] = null;
  const hitsBy = new Map<string, { team: Team; hits: number }>();
  const missesBy = new Map<string, number>();
  let assassinVictim: string | null = null;

  for (const clue of list) {
    const guesses = clue.guesses ?? [];
    const hits = guesses.filter((g) => g.color === clue.team).length;
    if (hits > 0 && (!bestClue || hits > bestClue.hits || (hits === bestClue.hits && clue.count > bestClue.count))) {
      bestClue = { word: clue.word, count: clue.count, team: clue.team, byName: clue.byName, hits };
    }
    for (const g of guesses) {
      if (g.color === clue.team) {
        const prev = hitsBy.get(g.byName);
        hitsBy.set(g.byName, { team: clue.team, hits: (prev?.hits ?? 0) + 1 });
      } else {
        missesBy.set(g.byName, (missesBy.get(g.byName) ?? 0) + 1);
        if (g.color === 'assassin') assassinVictim = g.byName;
      }
    }
  }

  let mvp: GameRecap['mvp'] = null;
  for (const [name, v] of hitsBy) {
    if (!mvp || v.hits > mvp.hits) mvp = { name, team: v.team, hits: v.hits };
  }

  let oops: GameRecap['oops'] = null;
  for (const [name, misses] of missesBy) {
    if (!oops || misses > oops.misses) oops = { name, misses };
  }

  return { bestClue, mvp, assassinVictim, oops, totalClues: list.length };
}

/* ------------------------------------------------------------------
 * Quick-chat reactions (allow-listed ids only — no free text to moderate)
 * ------------------------------------------------------------------ */

export interface ReactionDef {
  id: string;
  kind: 'emoji' | 'text';
  label: string;
}

export const REACTIONS: readonly ReactionDef[] = [
  { id: 'e_laugh', kind: 'emoji', label: '😂' },
  { id: 'e_fire', kind: 'emoji', label: '🔥' },
  { id: 'e_shock', kind: 'emoji', label: '😱' },
  { id: 'e_eyes', kind: 'emoji', label: '👀' },
  { id: 'e_think', kind: 'emoji', label: '🤔' },
  { id: 'e_clap', kind: 'emoji', label: '👏' },
  { id: 'e_facepalm', kind: 'emoji', label: '🤦' },
  { id: 'e_party', kind: 'emoji', label: '🥳' },
  { id: 'e_skull', kind: 'emoji', label: '💀' },
  { id: 'e_heart', kind: 'emoji', label: '❤️' },
  { id: 't_nice', kind: 'text', label: 'Nice clue!' },
  { id: 't_hurry', kind: 'text', label: 'Hurry up! ⏳' },
  { id: 't_what', kind: 'text', label: 'What was that?!' },
  { id: 't_trust', kind: 'text', label: 'Trust me 😎' },
  { id: 't_sure', kind: 'text', label: 'Are you sure?' },
  { id: 't_gg', kind: 'text', label: 'GG!' },
  { id: 't_close', kind: 'text', label: 'So close!' },
  { id: 't_genius', kind: 'text', label: 'Genius 🧠' },
];

const REACTION_MAP = new Map(REACTIONS.map((r) => [r.id, r]));

export function getReaction(id: string | undefined | null): ReactionDef | null {
  if (!id) return null;
  return REACTION_MAP.get(id) ?? null;
}

/* ------------------------------------------------------------------
 * Illustrated avatars (allow-listed ids a01..a12)
 * ------------------------------------------------------------------ */

export const AVATAR_IDS: readonly string[] = Array.from({ length: 12 }, (_, i) => `a${String(i + 1).padStart(2, '0')}`);

export function sanitizeAvatar(raw: unknown): string | null {
  return typeof raw === 'string' && AVATAR_IDS.includes(raw) ? raw : null;
}
