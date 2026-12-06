import { describe, expect, it } from 'vitest';
import {
  AVATAR_IDS,
  applySeriesWin,
  computeRecap,
  getReaction,
  getSeriesWinner,
  sanitizeAvatar,
  sanitizeSeries,
} from './extras';
import { createBoard } from './rules';
import type { ClueEntry } from './types';
import { WORD_PACKS, dealWords, getWordPool, sanitizeCustomWords } from './words';

describe('match series', () => {
  it('tracks best-of-3 wins and declares a champion at 2 wins', () => {
    let s = sanitizeSeries({ redWins: 0, blueWins: 0, length: 3 });
    s = applySeriesWin(s, 'red');
    expect(getSeriesWinner(s)).toBeNull();
    s = applySeriesWin(s, 'blue');
    s = applySeriesWin(s, 'red');
    expect(s).toEqual({ redWins: 2, blueWins: 1, length: 3 });
    expect(getSeriesWinner(s)).toBe('red');
    // Next win after a decided series starts fresh
    expect(applySeriesWin(s, 'blue')).toEqual({ redWins: 0, blueWins: 1, length: 3 });
  });

  it('never declares a champion in endless mode and sanitizes bad input', () => {
    const endless = { redWins: 9, blueWins: 0, length: 0 as const };
    expect(getSeriesWinner(endless)).toBeNull();
    expect(sanitizeSeries({ redWins: -4, blueWins: 'x', length: 7 })).toEqual({ redWins: 0, blueWins: 0, length: 3 });
  });
});

describe('game recap', () => {
  it('finds best clue, MVP, assassin victim and oops award', () => {
    const clues: Record<string, ClueEntry> = {
      a: {
        id: 'a', turnNumber: 1, team: 'red', word: 'OCEAN', count: 3, byUid: 'r', byName: 'RedSpy', timestamp: 1,
        guesses: [
          { cardIndex: 1, word: 'WAVE', color: 'red', byName: 'Ana', timestamp: 2 },
          { cardIndex: 2, word: 'SHIP', color: 'red', byName: 'Ana', timestamp: 3 },
          { cardIndex: 3, word: 'SAND', color: 'neutral', byName: 'Bo', timestamp: 4 },
        ],
      },
      b: {
        id: 'b', turnNumber: 2, team: 'blue', word: 'NIGHT', count: 1, byUid: 'b', byName: 'BlueSpy', timestamp: 5,
        guesses: [{ cardIndex: 4, word: 'SHADOW', color: 'assassin', byName: 'Cy', timestamp: 6 }],
      },
    };
    const recap = computeRecap(clues);
    expect(recap.bestClue?.word).toBe('OCEAN');
    expect(recap.bestClue?.hits).toBe(2);
    expect(recap.mvp).toEqual({ name: 'Ana', team: 'red', hits: 2 });
    expect(recap.assassinVictim).toBe('Cy');
    expect(recap.oops?.misses).toBe(1);
  });
});

describe('custom word packs & movies pack', () => {
  it('sanitizes pasted words: uppercase, dedupe, allow-list, length cap', () => {
    const words = sanitizeCustomWords('shah rukh, Biryani\nbiryani;  goa   trip \n<script>\n' + 'X'.repeat(30));
    expect(words).toEqual(['SHAH RUKH', 'BIRYANI', 'GOA TRIP']);
  });

  it('deals custom words and tops up from classic when fewer than 25', () => {
    const custom = ['CHAI', 'SAMOSA', 'CRICKET'];
    const pool = getWordPool(['custom'], custom);
    expect(pool).toEqual(expect.arrayContaining(custom));
    expect(pool.length).toBeGreaterThanOrEqual(25);
    const board = createBoard(['custom'], [], 'red', custom);
    expect(new Set(board.words).size).toBe(25);
    expect(dealWords(['custom'], [], 25, custom)).toHaveLength(25);
  });

  it('ships a large, unique Movies & TV pack that fits card limits', () => {
    const words = WORD_PACKS.pop_culture.words;
    expect(words.length).toBeGreaterThanOrEqual(200);
    expect(new Set(words).size).toBe(words.length);
    for (const w of words) {
      expect(w.length).toBeLessThanOrEqual(16);
      expect(w).toBe(w.toUpperCase());
    }
  });
});

describe('reactions & avatars allow-lists', () => {
  it('only accepts known reaction and avatar ids', () => {
    expect(getReaction('e_laugh')?.label).toBe('😂');
    expect(getReaction('<img onerror=x>')).toBeNull();
    expect(AVATAR_IDS).toHaveLength(12);
    expect(sanitizeAvatar('a07')).toBe('a07');
    expect(sanitizeAvatar('../../etc')).toBeNull();
  });
});

describe('custom words in mixed decks', () => {
  it('always deals some custom words when mixed with a large pack', () => {
    const custom = ['CHAI', 'SAMOSA', 'CRICKET', 'BIRYANI', 'GOA TRIP'];
    for (let i = 0; i < 10; i += 1) {
      const board = dealWords(['pop_culture', 'custom'], [], 25, custom);
      expect(new Set(board).size).toBe(25);
      expect(board.filter((w) => custom.includes(w))).toHaveLength(custom.length);
    }
  });
});
