import { generateRandomId, pickStartingTeam, secureShuffle } from './crypto';
import type {
  CardColor,
  ClueEntry,
  GuessRecord,
  PackId,
  PendingGuess,
  Player,
  RerollRequest,
  RoomMeta,
  RoomPublicState,
  RoomScores,
  Team,
} from './types';
import { ALL_PACK_IDS, dealWords } from './words';

export const BOARD_SIZE = 25;
export const UNLIMITED_GUESSES = -1;

const ROOM_CODE_REGEX = /^[A-Z2-9]{6}$/;
const DISPLAY_NAME_REGEX = /^[\p{L}\p{N}\s'._-]{1,20}$/u;
const CLUE_WORD_REGEX = /^[A-Za-z0-9'-]{1,30}$/;

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export function validateDisplayName(raw: string): ValidationResult<string> {
  const normalized = raw.trim().replace(/\s+/g, ' ');
  if (normalized.length < 1) {
    return { ok: false, error: 'Please enter a codename (1–20 characters).' };
  }
  if (normalized.length > 20) {
    return { ok: false, error: 'Codename must be 20 characters or fewer.' };
  }
  if (!DISPLAY_NAME_REGEX.test(normalized)) {
    return {
      ok: false,
      error: 'Use only letters, numbers, spaces, hyphens, periods, or apostrophes.',
    };
  }
  return { ok: true, value: normalized };
}

export function validateRoomCode(raw: string): ValidationResult<string> {
  const normalized = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!ROOM_CODE_REGEX.test(normalized)) {
    return {
      ok: false,
      error: 'Room code must be 6 characters (A–Z, 2–9).',
    };
  }
  return { ok: true, value: normalized };
}

export function sanitizePackIds(raw: readonly string[] | undefined): PackId[] {
  if (!Array.isArray(raw)) {
    return ['classic'];
  }
  const allowed = new Set<string>([...ALL_PACK_IDS, 'custom']);
  const filtered = Array.from(new Set(raw.filter((id): id is PackId => allowed.has(id))));
  return filtered.length > 0 ? filtered : ['classic'];
}

export function validateClue(
  rawWord: string,
  count: number,
  boardWords: readonly string[],
  revealed: Record<string, CardColor>,
): ValidationResult<{ word: string; count: number }> {
  const trimmed = rawWord.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a single-word clue.' };
  }
  if (/\s/.test(trimmed)) {
    return { ok: false, error: 'Clues must be a single word with no spaces.' };
  }
  if (!CLUE_WORD_REGEX.test(trimmed)) {
    return {
      ok: false,
      error: 'Clues may contain only letters, numbers, hyphens, or apostrophes (max 30 chars).',
    };
  }
  if (!Number.isInteger(count) || count < UNLIMITED_GUESSES || count > 9) {
    return { ok: false, error: 'Clue count must be 0–9 or Unlimited (∞).' };
  }

  const upper = trimmed.toUpperCase();
  const normalizedClue = upper.replace(/['-]/g, '');

  for (let i = 0; i < boardWords.length; i += 1) {
    if (revealed[String(i)]) {
      continue;
    }
    const cardWord = (boardWords[i] ?? '').toUpperCase();
    const normalizedCard = cardWord.replace(/['-]/g, '');
    if (upper === cardWord || normalizedClue === normalizedCard) {
      return {
        ok: false,
        error: `Clue "${upper}" matches an unrevealed word on the board.`,
      };
    }
    if (
      normalizedClue.length >= 4 &&
      normalizedCard.length >= 4 &&
      (normalizedClue.includes(normalizedCard) || normalizedCard.includes(normalizedClue))
    ) {
      return {
        ok: false,
        error: `Clue "${upper}" shares a word root with unrevealed card "${cardWord}".`,
      };
    }
  }

  return { ok: true, value: { word: upper, count } };
}

export interface GeneratedBoard {
  words: string[];
  keycard: CardColor[];
  startingTeam: Team;
  scores: RoomScores;
}

export function createBoard(
  packIds: readonly PackId[],
  excludeWords: readonly string[] = [],
  forcedStartingTeam?: Team,
  customWords: readonly string[] = [],
): GeneratedBoard {
  const startingTeam = forcedStartingTeam ?? pickStartingTeam();
  const secondTeam: Team = startingTeam === 'red' ? 'blue' : 'red';

  const colors: CardColor[] = [
    ...Array<CardColor>(9).fill(startingTeam),
    ...Array<CardColor>(8).fill(secondTeam),
    ...Array<CardColor>(7).fill('neutral'),
    'assassin',
  ];

  const keycard = secureShuffle(colors);
  const words = dealWords(packIds, excludeWords, BOARD_SIZE, customWords);

  return {
    words,
    keycard,
    startingTeam,
    scores: {
      redRemaining: startingTeam === 'red' ? 9 : 8,
      blueRemaining: startingTeam === 'blue' ? 9 : 8,
    },
  };
}

export function getTeamPlayers(
  players: Record<string, Player> | undefined,
  team: Team,
): { spymaster: Player | null; operatives: Player[] } {
  const list = Object.values(players ?? {}).sort((a, b) => a.joinedAt - b.joinedAt);
  let spymaster: Player | null = null;
  const operatives: Player[] = [];
  for (const player of list) {
    if (player.team !== team) continue;
    if (player.role === 'spymaster' && !spymaster) {
      spymaster = player;
    } else {
      operatives.push(player);
    }
  }
  return { spymaster, operatives };
}

export function canStartMatch(players: Record<string, Player> | undefined): {
  ok: boolean;
  reason?: string;
  warning?: string;
} {
  const red = getTeamPlayers(players, 'red');
  const blue = getTeamPlayers(players, 'blue');

  if (!red.spymaster || !blue.spymaster) {
    return {
      ok: false,
      reason: 'Both Red and Blue teams need a Spymaster before starting.',
    };
  }

  if (red.operatives.length === 0 || blue.operatives.length === 0) {
    return {
      ok: true,
      warning: 'One or both teams have no Operatives yet. You can still start or wait for friends to join.',
    };
  }

  return { ok: true };
}

export function getOpposingTeam(team: Team): Team {
  return team === 'red' ? 'blue' : 'red';
}

export function computeGuessesAllowed(clueCount: number): number {
  if (clueCount <= 0) {
    return UNLIMITED_GUESSES;
  }
  return clueCount + 1;
}

export function getLatestClueForTurn(
  clues: Record<string, ClueEntry> | undefined,
  turnNumber: number,
  team: Team,
): ClueEntry | null {
  const entries = Object.values(clues ?? {});
  const match = entries
    .filter((c) => c.turnNumber === turnNumber && c.team === team)
    .sort((a, b) => b.timestamp - a.timestamp)[0];
  return match ?? null;
}

export function getSortedClues(clues: Record<string, ClueEntry> | undefined): ClueEntry[] {
  return Object.values(clues ?? {}).sort((a, b) => b.timestamp - a.timestamp);
}

export interface ClueApplicationResult {
  nextMeta: RoomMeta;
  clueEntry: ClueEntry;
}

export function applyClue(
  publicState: RoomPublicState,
  rawWord: string,
  count: number,
  spymaster: Player,
  now = Date.now(),
): ValidationResult<ClueApplicationResult> {
  const { meta, words, revealed } = publicState;

  if (meta.status !== 'playing') {
    return { ok: false, error: 'Game is not currently active.' };
  }
  if (meta.phase !== 'clue') {
    return { ok: false, error: 'A clue has already been submitted for this turn.' };
  }
  if (spymaster.role !== 'spymaster' || spymaster.team !== meta.currentTurn) {
    return { ok: false, error: 'Only the active team Spymaster can submit a clue.' };
  }

  const validated = validateClue(rawWord, count, words, revealed);
  if (!validated.ok) {
    return validated;
  }

  const clueEntry: ClueEntry = {
    id: generateRandomId('clue'),
    turnNumber: meta.turnNumber,
    team: meta.currentTurn,
    word: validated.value.word,
    count: validated.value.count,
    byUid: spymaster.uid,
    byName: spymaster.name,
    timestamp: now,
    guesses: [],
  };

  const nextMeta: RoomMeta = {
    ...meta,
    phase: 'guess',
    guessesRemaining: computeGuessesAllowed(validated.value.count),
    guessesMadeThisTurn: 0,
    updatedAt: now,
  };

  return { ok: true, value: { nextMeta, clueEntry } };
}

export interface GuessResolutionResult {
  nextMeta: RoomMeta;
  nextScores: RoomScores;
  revealedColor: CardColor;
  guessRecord: GuessRecord;
  clueId: string | null;
}

export function resolveGuess(
  publicState: RoomPublicState,
  keycard: readonly CardColor[],
  pendingGuess: PendingGuess,
  now = Date.now(),
): ValidationResult<GuessResolutionResult> {
  const { meta, scores, words, revealed, clues } = publicState;

  if (meta.status !== 'playing' || meta.phase !== 'guess') {
    return { ok: false, error: 'Guesses can only be resolved during an active guess phase.' };
  }
  if (pendingGuess.team !== meta.currentTurn) {
    return { ok: false, error: 'Pending guess does not match the active team.' };
  }
  if (
    !Number.isInteger(pendingGuess.cardIndex) ||
    pendingGuess.cardIndex < 0 ||
    pendingGuess.cardIndex >= BOARD_SIZE
  ) {
    return { ok: false, error: 'Invalid card index.' };
  }
  if (revealed[String(pendingGuess.cardIndex)]) {
    return { ok: false, error: 'Card has already been revealed.' };
  }

  const revealedColor = keycard[pendingGuess.cardIndex];
  const cardWord = words[pendingGuess.cardIndex];
  if (!revealedColor || !cardWord) {
    return { ok: false, error: 'Board keycard data is incomplete.' };
  }

  const activeTeam = meta.currentTurn;
  const opposingTeam = getOpposingTeam(activeTeam);

  const nextScores: RoomScores = { ...scores };
  if (revealedColor === 'red') {
    nextScores.redRemaining = Math.max(0, nextScores.redRemaining - 1);
  } else if (revealedColor === 'blue') {
    nextScores.blueRemaining = Math.max(0, nextScores.blueRemaining - 1);
  }

  const latestClue = getLatestClueForTurn(clues, meta.turnNumber, activeTeam);
  const guessRecord: GuessRecord = {
    cardIndex: pendingGuess.cardIndex,
    word: cardWord,
    color: revealedColor,
    byName: pendingGuess.byName,
    timestamp: now,
  };

  let nextMeta: RoomMeta = {
    ...meta,
    guessesMadeThisTurn: meta.guessesMadeThisTurn + 1,
    updatedAt: now,
  };

  if (revealedColor === 'assassin') {
    nextMeta = {
      ...nextMeta,
      status: 'finished',
      winner: opposingTeam,
      winReason: 'assassin',
      guessesRemaining: 0,
    };
  } else if (nextScores.redRemaining === 0) {
    nextMeta = {
      ...nextMeta,
      status: 'finished',
      winner: 'red',
      winReason: 'agents_found',
      guessesRemaining: 0,
    };
  } else if (nextScores.blueRemaining === 0) {
    nextMeta = {
      ...nextMeta,
      status: 'finished',
      winner: 'blue',
      winReason: 'agents_found',
      guessesRemaining: 0,
    };
  } else if (revealedColor === activeTeam) {
    if (meta.guessesRemaining === UNLIMITED_GUESSES) {
      nextMeta = {
        ...nextMeta,
        guessesRemaining: UNLIMITED_GUESSES,
      };
    } else {
      const remaining = meta.guessesRemaining - 1;
      if (remaining <= 0) {
        nextMeta = {
          ...nextMeta,
          currentTurn: opposingTeam,
          phase: 'clue',
          guessesRemaining: 0,
          guessesMadeThisTurn: 0,
          turnNumber: meta.turnNumber + 1,
        };
      } else {
        nextMeta = {
          ...nextMeta,
          guessesRemaining: remaining,
        };
      }
    }
  } else {
    // Bystander or opposing team's agent ends the turn immediately
    nextMeta = {
      ...nextMeta,
      currentTurn: opposingTeam,
      phase: 'clue',
      guessesRemaining: 0,
      guessesMadeThisTurn: 0,
      turnNumber: meta.turnNumber + 1,
    };
  }

  return {
    ok: true,
    value: {
      nextMeta,
      nextScores,
      revealedColor,
      guessRecord,
      clueId: latestClue?.id ?? null,
    },
  };
}

export function applyEndTurn(
  publicState: RoomPublicState,
  actor: Player,
  now = Date.now(),
): ValidationResult<RoomMeta> {
  const { meta } = publicState;
  if (meta.status !== 'playing' || meta.phase !== 'guess') {
    return { ok: false, error: 'You can only end a turn during the guessing phase.' };
  }
  if (actor.team !== meta.currentTurn) {
    return { ok: false, error: 'Only the active team can end the current turn.' };
  }
  if (meta.guessesMadeThisTurn < 1) {
    return { ok: false, error: 'Make at least 1 guess before ending your turn.' };
  }

  return {
    ok: true,
    value: {
      ...meta,
      currentTurn: getOpposingTeam(meta.currentTurn),
      phase: 'clue',
      guessesRemaining: 0,
      guessesMadeThisTurn: 0,
      turnNumber: meta.turnNumber + 1,
      updatedAt: now,
    },
  };
}

export function createRerollRequest(
  actor: Player,
  packIds: readonly PackId[],
  now = Date.now(),
): RerollRequest {
  const cleanPacks = sanitizePackIds(packIds);
  return {
    id: generateRandomId('reroll'),
    requestedByUid: actor.uid,
    requestedByName: actor.name,
    requestedByTeam: actor.team,
    packIds: cleanPacks,
    redApproved: actor.team === 'red' && actor.role === 'spymaster',
    blueApproved: actor.team === 'blue' && actor.role === 'spymaster',
    createdAt: now,
  };
}

export function applyRerollApproval(
  request: RerollRequest,
  spymaster: Player,
): ValidationResult<{ nextRequest: RerollRequest; hasConsensus: boolean }> {
  if (spymaster.role !== 'spymaster' || (spymaster.team !== 'red' && spymaster.team !== 'blue')) {
    return { ok: false, error: 'Only Red or Blue Spymasters can approve a board refresh.' };
  }

  const nextRequest: RerollRequest = {
    ...request,
    redApproved: request.redApproved || spymaster.team === 'red',
    blueApproved: request.blueApproved || spymaster.team === 'blue',
  };

  return {
    ok: true,
    value: {
      nextRequest,
      hasConsensus: nextRequest.redApproved && nextRequest.blueApproved,
    },
  };
}

export function formatClueCount(count: number): string {
  return count === UNLIMITED_GUESSES ? '∞' : String(count);
}
