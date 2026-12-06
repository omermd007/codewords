export type Team = 'red' | 'blue';
export type SeatTeam = Team | 'spectator';
export type Role = 'spymaster' | 'operative';
export type CardColor = 'red' | 'blue' | 'neutral' | 'assassin';
export type GameStatus = 'lobby' | 'playing' | 'finished';
export type TurnPhase = 'clue' | 'guess';
export type WinReason = 'agents_found' | 'assassin';

export type BuiltInPackId = 'classic' | 'tech' | 'pop_culture' | 'travel';
export type PackId = BuiltInPackId | 'custom';

/** Allow-listed illustrated avatar ids: a01..a12 */
export type AvatarId = string;

export interface Player {
  uid: string;
  name: string;
  team: SeatTeam;
  role: Role;
  online: boolean;
  joinedAt: number;
  avatar?: AvatarId | null;
}

export interface GuessRecord {
  cardIndex: number;
  word: string;
  color: CardColor;
  byName: string;
  timestamp: number;
}

export interface ClueEntry {
  id: string;
  turnNumber: number;
  team: Team;
  word: string;
  /** -1 represents Unlimited (∞), 0 represents Zero (unlimited guesses), 1..9 normal counts */
  count: number;
  byUid: string;
  byName: string;
  timestamp: number;
  guesses?: GuessRecord[];
}

export interface PendingGuess {
  cardIndex: number;
  byUid: string;
  byName: string;
  team: Team;
  timestamp: number;
}

export interface RerollRequest {
  id: string;
  requestedByUid: string;
  requestedByName: string;
  requestedByTeam: SeatTeam;
  packIds: PackId[];
  redApproved: boolean;
  blueApproved: boolean;
  createdAt: number;
}

export interface RoomScores {
  redRemaining: number;
  blueRemaining: number;
}

/** 0 = endless series, 3 = best of 3, 5 = best of 5 */
export type SeriesLength = 0 | 3 | 5;

export interface SeriesState {
  redWins: number;
  blueWins: number;
  length: SeriesLength;
}

/** One quick-chat slot per player; `value` is an allow-listed reaction id. */
export interface Reaction {
  id: string;
  value: string;
  ts: number;
}

export interface RoomMeta {
  code: string;
  hostUid: string;
  status: GameStatus;
  packIds: PackId[];
  startingTeam: Team;
  currentTurn: Team;
  phase: TurnPhase;
  /** -1 means unlimited guesses (for 0 or ∞ clues) */
  guessesRemaining: number;
  guessesMadeThisTurn: number;
  turnNumber: number;
  boardVersion: number;
  winner: Team | null;
  winReason: WinReason | null;
  startRequestedAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface RoomPublicState {
  meta: RoomMeta;
  scores: RoomScores;
  players: Record<string, Player>;
  words: string[];
  revealed: Record<string, CardColor>;
  votes: Record<string, Record<string, boolean>>;
  pendingGuess: PendingGuess | null;
  clues: Record<string, ClueEntry>;
  rerollRequest: RerollRequest | null;
  series: SeriesState;
  customWords: string[];
  reactions: Record<string, Reaction>;
}

export interface RoomSecretState {
  boardVersion: number;
  keycard: CardColor[];
}

export interface RoomSnapshot {
  publicState: RoomPublicState | null;
  secretState: RoomSecretState | null;
}
