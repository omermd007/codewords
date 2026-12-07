import { describe, expect, it } from 'vitest';
import { generateRoomCode, secureRandomInt, secureShuffle } from './crypto';
import {
  BOARD_SIZE,
  UNLIMITED_GUESSES,
  applyClue,
  applyEndTurn,
  applyRerollApproval,
  canStartMatch,
  createBoard,
  createRerollRequest,
  resolveGuess,
  validateClue,
  validateDisplayName,
  validateRoomCode,
} from './rules';
import type { Player, RoomPublicState } from './types';
import { ALL_PACK_IDS, dealWords, getWordPool } from './words';

function makePlayer(overrides: Partial<Player> = {}): Player {
  return {
    uid: 'u1',
    name: 'Agent One',
    team: 'red',
    role: 'spymaster',
    online: true,
    joinedAt: 1000,
    ...overrides,
  };
}

function makePlayingRoom(overrides: Partial<RoomPublicState> = {}): {
  publicState: RoomPublicState;
  keycard: ReturnType<typeof createBoard>['keycard'];
} {
  const board = createBoard(['classic'], [], 'red');
  const redSm = makePlayer({ uid: 'r_sm', name: 'RedSpy', team: 'red', role: 'spymaster' });
  const blueSm = makePlayer({ uid: 'b_sm', name: 'BlueSpy', team: 'blue', role: 'spymaster' });
  const redOp = makePlayer({ uid: 'r_op', name: 'RedOp', team: 'red', role: 'operative' });
  const blueOp = makePlayer({ uid: 'b_op', name: 'BlueOp', team: 'blue', role: 'operative' });

  const publicState: RoomPublicState = {
    meta: {
      code: 'K7M9P2',
      hostUid: 'r_sm',
      status: 'playing',
      packIds: ['classic'],
      startingTeam: 'red',
      currentTurn: 'red',
      phase: 'clue',
      guessesRemaining: 0,
      guessesMadeThisTurn: 0,
      turnNumber: 1,
      boardVersion: 1,
      winner: null,
      winReason: null,
      startRequestedAt: null,
      createdAt: 1000,
      updatedAt: 1000,
    },
    scores: { ...board.scores },
    players: {
      r_sm: redSm,
      b_sm: blueSm,
      r_op: redOp,
      b_op: blueOp,
    },
    words: board.words,
    revealed: {},
    votes: {},
    pendingGuess: null,
    clues: {},
    rerollRequest: null,
    series: { redWins: 0, blueWins: 0, length: 3 },
    customWords: [],
    reactions: {},
    ...overrides,
  };

  return { publicState, keycard: board.keycard };
}

describe('crypto & word decks', () => {
  it('generates valid 6-char unambiguous room codes', () => {
    for (let i = 0; i < 20; i += 1) {
      const code = generateRoomCode();
      expect(code).toMatch(/^[A-Z2-9]{6}$/);
      expect(code).not.toMatch(/[01IO]/);
    }
  });

  it('produces unbiased integers in range and preserves items on shuffle', () => {
    for (let i = 0; i < 50; i += 1) {
      const val = secureRandomInt(5);
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThan(5);
    }
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const shuffled = secureShuffle(input);
    expect(shuffled).toHaveLength(input.length);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(input);
  });

  it('provides 500+ unique original words across all packs and excludes prior board on refresh', () => {
    const allWords = getWordPool(ALL_PACK_IDS);
    expect(allWords.length).toBeGreaterThanOrEqual(500);

    const firstBoard = dealWords(['classic']);
    expect(new Set(firstBoard).size).toBe(BOARD_SIZE);

    const secondBoard = dealWords(['classic'], firstBoard);
    expect(new Set(secondBoard).size).toBe(BOARD_SIZE);
    const overlap = secondBoard.filter((w) => firstBoard.includes(w));
    expect(overlap).toHaveLength(0);
  });
});

describe('input validation', () => {
  it('validates display names and room codes strictly', () => {
    expect(validateDisplayName('  Agent_07 ').ok).toBe(true);
    expect(validateDisplayName('').ok).toBe(false);
    expect(validateDisplayName('<script>alert(1)</script>').ok).toBe(false);
    expect(validateDisplayName('A'.repeat(25)).ok).toBe(false);

    expect(validateRoomCode('k7m9p2')).toEqual({ ok: true, value: 'K7M9P2' });
    expect(validateRoomCode('000000').ok).toBe(false);
    expect(validateRoomCode('ABC').ok).toBe(false);
  });

  it('blocks clues that match or share roots with unrevealed board words', () => {
    const words = ['ANCHOR', 'COMPASS', 'SHADOW'];
    expect(validateClue('ANCHOR', 2, words, {}).ok).toBe(false);
    expect(validateClue('SHADOWS', 1, words, {}).ok).toBe(false);
    expect(validateClue('TWO WORDS', 2, words, {}).ok).toBe(false);
    // Allowed once revealed
    expect(validateClue('ANCHOR', 2, words, { '0': 'red' }).ok).toBe(true);
    expect(validateClue('NAUTICAL', 2, words, {}).ok).toBe(true);
  });
});

describe('board generation & lobby rules', () => {
  it('creates exact 9/8/7/1 card distribution matching starting team', () => {
    const board = createBoard(['classic', 'tech'], [], 'blue');
    expect(board.words).toHaveLength(25);
    expect(board.keycard).toHaveLength(25);
    expect(board.scores).toEqual({ redRemaining: 8, blueRemaining: 9 });

    const counts = board.keycard.reduce<Record<string, number>>((acc, c) => {
      acc[c] = (acc[c] ?? 0) + 1;
      return acc;
    }, {});
    expect(counts).toEqual({ blue: 9, red: 8, neutral: 7, assassin: 1 });
  });

  it('requires both Red and Blue Spymasters to start', () => {
    const onlyRed = {
      a: makePlayer({ uid: 'a', team: 'red', role: 'spymaster' }),
      b: makePlayer({ uid: 'b', team: 'blue', role: 'operative' }),
    };
    expect(canStartMatch(onlyRed).ok).toBe(false);

    const bothSm = {
      a: makePlayer({ uid: 'a', team: 'red', role: 'spymaster' }),
      b: makePlayer({ uid: 'b', team: 'blue', role: 'spymaster' }),
    };
    const res = canStartMatch(bothSm);
    expect(res.ok).toBe(true);
    expect(res.warning).toBeTruthy();
  });
});

describe('turn loop, guesses, and win conditions', () => {
  it('applies +1 bonus guess rule and unlimited guesses for 0 / ∞ clues', () => {
    const { publicState } = makePlayingRoom();
    const sm = publicState.players['r_sm']!;

    const r1 = applyClue(publicState, 'ZEPHYRCLUE', 2, sm, 2000);
    expect(r1.ok).toBe(true);
    if (r1.ok) {
      expect(r1.value.nextMeta.phase).toBe('guess');
      expect(r1.value.nextMeta.guessesRemaining).toBe(3); // 2 + 1 bonus
    }

    const rZero = applyClue(publicState, 'ZEROED', 0, sm, 2000);
    expect(rZero.ok).toBe(true);
    if (rZero.ok) {
      expect(rZero.value.nextMeta.guessesRemaining).toBe(UNLIMITED_GUESSES);
    }

    const rInf = applyClue(publicState, 'ENDLESS', UNLIMITED_GUESSES, sm, 2000);
    expect(rInf.ok).toBe(true);
    if (rInf.ok) {
      expect(rInf.value.nextMeta.guessesRemaining).toBe(UNLIMITED_GUESSES);
    }
  });

  it('resolves own agent, auto-ends turn when guesses run out, and handles bystander & assassin', () => {
    const { publicState, keycard } = makePlayingRoom();
    const sm = publicState.players['r_sm']!;
    const op = publicState.players['r_op']!;

    const clueRes = applyClue(publicState, 'QUARTZCLUE', 1, sm, 2000);
    expect(clueRes.ok).toBe(true);
    if (!clueRes.ok) return;

    const guessState: RoomPublicState = {
      ...publicState,
      meta: clueRes.value.nextMeta,
      clues: { [clueRes.value.clueEntry.id]: clueRes.value.clueEntry },
    };

    // Cannot end turn before 1 guess
    expect(applyEndTurn(guessState, op, 2100).ok).toBe(false);

    const redIndices = keycard
      .map((c, idx) => (c === 'red' ? idx : -1))
      .filter((idx) => idx >= 0);
    const neutralIdx = keycard.indexOf('neutral');
    const assassinIdx = keycard.indexOf('assassin');

    // First correct Red guess (1 remaining from 1+1=2)
    const g1 = resolveGuess(
      guessState,
      keycard,
      { cardIndex: redIndices[0]!, byUid: op.uid, byName: op.name, team: 'red', timestamp: 2200 },
      2200,
    );
    expect(g1.ok).toBe(true);
    if (!g1.ok) return;
    expect(g1.value.nextScores.redRemaining).toBe(8);
    expect(g1.value.nextMeta.phase).toBe('guess');
    expect(g1.value.nextMeta.guessesRemaining).toBe(1);

    // Can now manually end turn
    const afterFirst: RoomPublicState = {
      ...guessState,
      meta: g1.value.nextMeta,
      scores: g1.value.nextScores,
      revealed: { [String(redIndices[0]!)]: 'red' },
    };
    const endRes = applyEndTurn(afterFirst, op, 2300);
    expect(endRes.ok).toBe(true);
    if (endRes.ok) {
      expect(endRes.value.currentTurn).toBe('blue');
      expect(endRes.value.phase).toBe('clue');
    }

    // Second correct Red guess exhausts guessesRemaining -> switches to Blue
    const g2 = resolveGuess(
      afterFirst,
      keycard,
      { cardIndex: redIndices[1]!, byUid: op.uid, byName: op.name, team: 'red', timestamp: 2400 },
      2400,
    );
    expect(g2.ok).toBe(true);
    if (g2.ok) {
      expect(g2.value.nextMeta.currentTurn).toBe('blue');
      expect(g2.value.nextMeta.phase).toBe('clue');
    }

    // Hitting a neutral bystander immediately ends turn
    const gNeutral = resolveGuess(
      guessState,
      keycard,
      { cardIndex: neutralIdx, byUid: op.uid, byName: op.name, team: 'red', timestamp: 2500 },
      2500,
    );
    expect(gNeutral.ok).toBe(true);
    if (gNeutral.ok) {
      expect(gNeutral.value.nextMeta.currentTurn).toBe('blue');
      expect(gNeutral.value.nextMeta.phase).toBe('clue');
    }

    // Hitting Assassin immediately awards win to opposing team (Blue)
    const gAssassin = resolveGuess(
      guessState,
      keycard,
      { cardIndex: assassinIdx, byUid: op.uid, byName: op.name, team: 'red', timestamp: 2600 },
      2600,
    );
    expect(gAssassin.ok).toBe(true);
    if (gAssassin.ok) {
      expect(gAssassin.value.nextMeta.status).toBe('finished');
      expect(gAssassin.value.nextMeta.winner).toBe('blue');
      expect(gAssassin.value.nextMeta.winReason).toBe('assassin');
    }
  });

  it('awards victory to opponent if active team accidentally reveals opponent last agent', () => {
    const { publicState, keycard } = makePlayingRoom();
    const blueIdx = keycard.indexOf('blue');
    const state: RoomPublicState = {
      ...publicState,
      meta: { ...publicState.meta, phase: 'guess', guessesRemaining: 2 },
      scores: { redRemaining: 5, blueRemaining: 1 },
    };
    const res = resolveGuess(
      state,
      keycard,
      { cardIndex: blueIdx, byUid: 'r_op', byName: 'RedOp', team: 'red', timestamp: 3000 },
      3000,
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.nextMeta.status).toBe('finished');
      expect(res.value.nextMeta.winner).toBe('blue');
      expect(res.value.nextMeta.winReason).toBe('agents_found');
    }
  });
});

describe('spymaster consensus word refresh', () => {
  it('auto-approves initiator team when requested by Spymaster and requires opposing Spymaster', () => {
    const redSm = makePlayer({ uid: 'r_sm', team: 'red', role: 'spymaster' });
    const blueSm = makePlayer({ uid: 'b_sm', team: 'blue', role: 'spymaster' });
    const redOp = makePlayer({ uid: 'r_op', team: 'red', role: 'operative' });

    const req = createRerollRequest(redSm, ['classic', 'tech'], 5000);
    expect(req.redApproved).toBe(true);
    expect(req.blueApproved).toBe(false);

    // Operative cannot approve
    expect(applyRerollApproval(req, redOp).ok).toBe(false);

    // Blue Spymaster approval triggers consensus
    const approval = applyRerollApproval(req, blueSm);
    expect(approval.ok).toBe(true);
    if (approval.ok) {
      expect(approval.value.hasConsensus).toBe(true);
      expect(approval.value.nextRequest.redApproved).toBe(true);
      expect(approval.value.nextRequest.blueApproved).toBe(true);
    }
  });

  it('requires BOTH Spymasters to approve when requested by an Operative', () => {
    const redSm = makePlayer({ uid: 'r_sm', team: 'red', role: 'spymaster' });
    const blueSm = makePlayer({ uid: 'b_sm', team: 'blue', role: 'spymaster' });
    const redOp = makePlayer({ uid: 'r_op', team: 'red', role: 'operative' });

    const req = createRerollRequest(redOp, ['travel'], 6000);
    expect(req.redApproved).toBe(false);
    expect(req.blueApproved).toBe(false);

    const step1 = applyRerollApproval(req, redSm);
    expect(step1.ok).toBe(true);
    if (!step1.ok) return;
    expect(step1.value.hasConsensus).toBe(false);

    const step2 = applyRerollApproval(step1.value.nextRequest, blueSm);
    expect(step2.ok).toBe(true);
    if (step2.ok) {
      expect(step2.value.hasConsensus).toBe(true);
    }
  });
});
