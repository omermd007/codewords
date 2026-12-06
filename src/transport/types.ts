import type { PackId, Role, RoomSnapshot, SeatTeam, SeriesLength } from '../engine/types';

export type TransportMode = 'firebase' | 'local';

export interface AuthUser {
  uid: string;
}

export interface RoomTransport {
  readonly mode: TransportMode;
  ensureAuth(): Promise<AuthUser>;
  createRoom(hostName: string, packIds: PackId[], avatar?: string | null): Promise<{ code: string; uid: string }>;
  joinRoom(code: string, playerName: string, avatar?: string | null): Promise<{ uid: string }>;
  updateAvatar(code: string, uid: string, avatar: string): Promise<void>;
  updateCustomWords(code: string, words: string[]): Promise<void>;
  updateSeriesLength(code: string, length: SeriesLength): Promise<void>;
  resetSeries(code: string): Promise<void>;
  sendReaction(code: string, uid: string, reactionId: string): Promise<void>;
  subscribeRoom(
    code: string,
    uid: string,
    onChange: (snapshot: RoomSnapshot) => void,
    onError: (message: string) => void,
  ): () => void;
  updateSeat(code: string, uid: string, team: SeatTeam, role: Role): Promise<void>;
  updatePacks(code: string, packIds: PackId[]): Promise<void>;
  startGame(code: string, actorUid: string): Promise<void>;
  fulfillStartRequest(code: string, spymasterUid: string): Promise<void>;
  submitClue(code: string, spymasterUid: string, word: string, count: number): Promise<void>;
  toggleVote(code: string, uid: string, cardIndex: number): Promise<void>;
  lockGuess(code: string, uid: string, cardIndex: number): Promise<void>;
  cancelPendingGuess(code: string, uid: string): Promise<void>;
  resolvePendingGuess(code: string, spymasterUid: string): Promise<void>;
  endTurn(code: string, uid: string): Promise<void>;
  requestReroll(code: string, uid: string, packIds: PackId[]): Promise<void>;
  respondReroll(code: string, spymasterUid: string, approve: boolean): Promise<void>;
  returnToLobby(code: string, uid: string): Promise<void>;
  leaveRoom(code: string, uid: string): Promise<void>;
}
