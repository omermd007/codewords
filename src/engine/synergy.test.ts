import { describe, expect, it } from 'vitest';
import { MOVIES_TAGGED_ENTRIES, MOVIES_TV_WORDS } from './moviesPack';
import { BOARD_SIZE, createBoard } from './rules';
import { getWordTags } from './synergy';
import type { CardColor, Team } from './types';
import { WORD_PACKS } from './words';

function teamSynergyStats(words: readonly string[], keycard: readonly CardColor[], team: Team) {
  const teamWords = words.filter((_, i) => keycard[i] === team);
  const tagCounts = new Map<string, number>();
  for (const w of teamWords) {
    for (const tag of getWordTags(w)) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const connectedCards = teamWords.filter((w) =>
    getWordTags(w).some((tag) => (tagCounts.get(tag) ?? 0) >= 2),
  ).length;
  const clueGroups = Array.from(tagCounts.values()).filter((n) => n >= 2).length;
  return { connectedCards, clueGroups };
}

function assertExactDistribution(keycard: readonly CardColor[], startingTeam: Team) {
  const counts = keycard.reduce<Record<string, number>>((acc, c) => {
    acc[c] = (acc[c] ?? 0) + 1;
    return acc;
  }, {});
  expect(counts[startingTeam]).toBe(9);
  expect(counts[startingTeam === 'red' ? 'blue' : 'red']).toBe(8);
  expect(counts.neutral).toBe(7);
  expect(counts.assassin).toBe(1);
}

describe('upgraded word decks', () => {
  it('ships an A–Z polysemous Classic deck with >= 380 unique words <= 16 chars', () => {
    const classic = WORD_PACKS.classic.words;
    expect(classic.length).toBeGreaterThanOrEqual(380);
    expect(new Set(classic).size).toBe(classic.length);

    const nzWords = classic.filter((w) => /^[N-Z]/.test(w));
    expect(nzWords.length).toBeGreaterThanOrEqual(100);

    for (const w of classic) {
      expect(w).toBe(w.toUpperCase());
      expect(w.length).toBeLessThanOrEqual(16);
    }
  });

  it('ships >= 210 unique Movies & TV words <= 16 chars with >= 2 semantic tags each', () => {
    expect(MOVIES_TV_WORDS.length).toBeGreaterThanOrEqual(210);
    expect(new Set(MOVIES_TV_WORDS).size).toBe(MOVIES_TV_WORDS.length);

    for (const entry of MOVIES_TAGGED_ENTRIES) {
      expect(entry.word).toBe(entry.word.toUpperCase());
      expect(entry.word.length).toBeLessThanOrEqual(16);
      expect(entry.tags.length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('synergy-seeded board dealer', () => {
  it('deals 40 rich Movies & TV boards where both teams have strong clue clusters', () => {
    const startMs = performance.now();
    for (let i = 0; i < 40; i += 1) {
      const board = createBoard(['pop_culture']);
      expect(board.words).toHaveLength(BOARD_SIZE);
      expect(new Set(board.words).size).toBe(BOARD_SIZE);
      assertExactDistribution(board.keycard, board.startingTeam);

      const red = teamSynergyStats(board.words, board.keycard, 'red');
      const blue = teamSynergyStats(board.words, board.keycard, 'blue');
      expect(red.connectedCards).toBeGreaterThanOrEqual(6);
      expect(blue.connectedCards).toBeGreaterThanOrEqual(6);
      expect(red.clueGroups).toBeGreaterThanOrEqual(2);
      expect(blue.clueGroups).toBeGreaterThanOrEqual(2);

      // Reroll excludes all prior board words
      const rerolled = createBoard(['pop_culture'], board.words);
      expect(new Set(rerolled.words).size).toBe(BOARD_SIZE);
      const overlap = rerolled.words.filter((w) => board.words.includes(w));
      expect(overlap).toHaveLength(0);
    }
    const perBoardMs = (performance.now() - startMs) / 80;
    expect(perBoardMs).toBeLessThan(15);
  });

  it('deals 40 balanced Classic boards respecting distribution and excludeWords', () => {
    let totalConnected = 0;
    for (let i = 0; i < 40; i += 1) {
      const board = createBoard(['classic']);
      expect(board.words).toHaveLength(BOARD_SIZE);
      expect(new Set(board.words).size).toBe(BOARD_SIZE);
      assertExactDistribution(board.keycard, board.startingTeam);

      const red = teamSynergyStats(board.words, board.keycard, 'red');
      const blue = teamSynergyStats(board.words, board.keycard, 'blue');
      expect(red.connectedCards).toBeGreaterThanOrEqual(4);
      expect(blue.connectedCards).toBeGreaterThanOrEqual(4);
      expect(red.clueGroups).toBeGreaterThanOrEqual(2);
      expect(blue.clueGroups).toBeGreaterThanOrEqual(2);
      totalConnected += red.connectedCards + blue.connectedCards;

      const rerolled = createBoard(['classic'], board.words);
      expect(new Set(rerolled.words).size).toBe(BOARD_SIZE);
      const overlap = rerolled.words.filter((w) => board.words.includes(w));
      expect(overlap).toHaveLength(0);
    }
    expect(totalConnected / 80).toBeGreaterThanOrEqual(6);
  });

  it('splits mixed Movies & TV + Classic boards evenly (~12-13 each) and contains no chopped titles', () => {
    const banned = [
      'CATCH ME',
      'DEVIL WEARS',
      'ZINDAGI',
      'HOW I MET',
      'BIG BANG',
      'SAVING RYAN',
      'WOLF OF WALL ST',
      'BOHEMIAN',
      'SLUMDOG',
    ];
    for (const bad of banned) {
      expect(MOVIES_TV_WORDS).not.toContain(bad);
    }

    const movieSet = new Set(MOVIES_TV_WORDS);
    const classicSet = new Set(WORD_PACKS.classic.words);

    for (let i = 0; i < 40; i += 1) {
      const board = createBoard(['pop_culture', 'classic']);
      expect(board.words).toHaveLength(BOARD_SIZE);
      expect(new Set(board.words).size).toBe(BOARD_SIZE);

      let movieOnly = 0;
      let classicOnly = 0;
      for (const w of board.words) {
        const inM = movieSet.has(w);
        const inC = classicSet.has(w);
        if (inM && !inC) movieOnly += 1;
        else if (inC && !inM) classicOnly += 1;
      }
      // Every deal must stay evenly split (11..14 of each when accounting for rare shared nouns like ALIEN/TITAN)
      expect(movieOnly).toBeGreaterThanOrEqual(10);
      expect(movieOnly).toBeLessThanOrEqual(14);
      expect(classicOnly).toBeGreaterThanOrEqual(10);
      expect(classicOnly).toBeLessThanOrEqual(14);
    }
  });
});
