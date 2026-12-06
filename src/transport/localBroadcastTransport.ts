import { generateRandomId, generateRoomCode } from '../engine/crypto';
import { applySeriesWin, getReaction, sanitizeAvatar } from '../engine/extras';
import {
  applyClue,
  applyEndTurn,
  applyRerollApproval,
  canStartMatch,
  createBoard,
  createRerollRequest,
  getTeamPlayers,
  resolveGuess,
  sanitizePackIds,
  validateDisplayName,
  validateRoomCode,
} from '../engine/rules';
import type {
  PackId,
  PendingGuess,
  Player,
  Role,
  RoomPublicState,
  RoomSecretState,
  RoomSnapshot,
  SeatTeam,
  SeriesLength,
} from '../engine/types';
import { sanitizeCustomWords } from '../engine/words';
import type { AuthUser, RoomTransport } from './types';

interface LocalRoomRecord {
  publicState: RoomPublicState;
  secretState: RoomSecretState | null;
}

type BroadcastMessage =
  | { type: 'STATE_SYNC'; code: string; publicState: RoomPublicState; secretState: RoomSecretState | null; senderId: string }
  | { type: 'REQUEST_SYNC'; code: string; senderId: string }
  | { type: 'RPC_REQUEST'; requestId: string; code: string; action: string; payload: Record<string, unknown>; senderId: string }
  | { type: 'RPC_RESPONSE'; requestId: string; ok: boolean; error?: string; senderId: string };

const CHANNEL_NAME = 'codeword-local-demo-v1';

/**
 * In-memory + BroadcastChannel multi-tab transport for instant local testing
 * before Firebase Spark credentials are configured.
 * Never persists auth tokens or secret keycards to localStorage/sessionStorage.
 */
export class LocalBroadcastTransport implements RoomTransport {
  readonly mode = 'local' as const;
  private readonly tabUid: string = generateRandomId('local');
  private readonly ownedRooms = new Map<string, LocalRoomRecord>();
  private readonly cachedRooms = new Map<string, LocalRoomRecord>();
  private readonly listeners = new Map<string, Set<(snapshot: RoomSnapshot) => void>>();
  private readonly pendingRpc = new Map<
    string,
    { resolve: () => void; reject: (err: Error) => void; timer: number }
  >();
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.addEventListener('message', (event: MessageEvent<BroadcastMessage>) => {
        this.handleChannelMessage(event.data);
      });
    }
  }

  async ensureAuth(): Promise<AuthUser> {
    return { uid: this.tabUid };
  }

  private getSnapshotForUser(record: LocalRoomRecord | undefined, uid: string): RoomSnapshot {
    if (!record) {
      return { publicState: null, secretState: null };
    }
    const me = record.publicState.players[uid];
    const canSeeSecret = Boolean(
      me?.role === 'spymaster' || record.publicState.meta.status === 'finished',
    );
    return {
      publicState: structuredClone(record.publicState),
      secretState: canSeeSecret && record.secretState ? structuredClone(record.secretState) : null,
    };
  }

  private notifyListeners(code: string): void {
    const record = this.ownedRooms.get(code) ?? this.cachedRooms.get(code);
    const set = this.listeners.get(code);
    if (!set) return;
    const snap = this.getSnapshotForUser(record, this.tabUid);
    for (const cb of set) {
      cb(snap);
    }
  }

  private broadcastState(code: string): void {
    const record = this.ownedRooms.get(code);
    if (!record) return;
    this.cachedRooms.set(code, structuredClone(record));
    this.notifyListeners(code);
    this.channel?.postMessage({
      type: 'STATE_SYNC',
      code,
      publicState: record.publicState,
      secretState: record.secretState,
      senderId: this.tabUid,
    } satisfies BroadcastMessage);
  }

  private handleChannelMessage(msg: BroadcastMessage): void {
    if (!msg || msg.senderId === this.tabUid) return;

    if (msg.type === 'STATE_SYNC') {
      this.cachedRooms.set(msg.code, {
        publicState: msg.publicState,
        secretState: msg.secretState,
      });
      this.notifyListeners(msg.code);
      return;
    }

    if (msg.type === 'REQUEST_SYNC') {
      if (this.ownedRooms.has(msg.code)) {
        this.broadcastState(msg.code);
      }
      return;
    }

    if (msg.type === 'RPC_RESPONSE') {
      const pending = this.pendingRpc.get(msg.requestId);
      if (!pending) return;
      window.clearTimeout(pending.timer);
      this.pendingRpc.delete(msg.requestId);
      if (msg.ok) {
        pending.resolve();
      } else {
        pending.reject(new Error(msg.error ?? 'Action failed.'));
      }
      return;
    }

    if (msg.type === 'RPC_REQUEST') {
      if (!this.ownedRooms.has(msg.code)) return;
      try {
        this.executeAuthoritative(msg.code, msg.action, msg.payload);
        this.channel?.postMessage({
          type: 'RPC_RESPONSE',
          requestId: msg.requestId,
          ok: true,
          senderId: this.tabUid,
        } satisfies BroadcastMessage);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Action failed.';
        this.channel?.postMessage({
          type: 'RPC_RESPONSE',
          requestId: msg.requestId,
          ok: false,
          error: message,
          senderId: this.tabUid,
        } satisfies BroadcastMessage);
      }
    }
  }

  private dispatch(code: string, action: string, payload: Record<string, unknown>): Promise<void> {
    if (this.ownedRooms.has(code)) {
      this.executeAuthoritative(code, action, payload);
      return Promise.resolve();
    }
    if (!this.channel) {
      return Promise.reject(new Error('Room not found in this browser session.'));
    }

    const requestId = generateRandomId('rpc');
    return new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        this.pendingRpc.delete(requestId);
        reject(new Error('Room host tab did not respond. Keep the creator tab open in Local Demo mode.'));
      }, 2500);
      this.pendingRpc.set(requestId, { resolve, reject, timer });
      this.channel?.postMessage({
        type: 'RPC_REQUEST',
        requestId,
        code,
        action,
        payload,
        senderId: this.tabUid,
      } satisfies BroadcastMessage);
    });
  }

  private dealBoard(record: LocalRoomRecord, packIds: PackId[]): void {
    const pub = record.publicState;
    const board = createBoard(packIds, pub.words, undefined, pub.customWords);
    const now = Date.now();
    const nextVersion = pub.meta.boardVersion + 1;

    record.secretState = {
      boardVersion: nextVersion,
      keycard: board.keycard,
    };
    record.publicState = {
      ...pub,
      meta: {
        ...pub.meta,
        status: 'playing',
        packIds: sanitizePackIds(packIds),
        startingTeam: board.startingTeam,
        currentTurn: board.startingTeam,
        phase: 'clue',
        guessesRemaining: 0,
        guessesMadeThisTurn: 0,
        turnNumber: 1,
        boardVersion: nextVersion,
        winner: null,
        winReason: null,
        startRequestedAt: null,
        updatedAt: now,
      },
      scores: board.scores,
      words: board.words,
      revealed: {},
      votes: {},
      pendingGuess: null,
      clues: {},
      rerollRequest: null,
    };
  }

  private executeAuthoritative(
    code: string,
    action: string,
    payload: Record<string, unknown>,
  ): void {
    const record = this.ownedRooms.get(code);
    if (!record) {
      throw new Error('Room not found.');
    }
    const pub = record.publicState;

    switch (action) {
      case 'join': {
        const uid = String(payload.uid);
        const name = String(payload.name);
        const avatar = sanitizeAvatar(payload.avatar);
        const existing = pub.players[uid];
        if (existing) {
          existing.name = name;
          existing.online = true;
          if (avatar) existing.avatar = avatar;
        } else {
          const red = getTeamPlayers(pub.players, 'red');
          const blue = getTeamPlayers(pub.players, 'blue');
          const redCount = (red.spymaster ? 1 : 0) + red.operatives.length;
          const blueCount = (blue.spymaster ? 1 : 0) + blue.operatives.length;
          const team: SeatTeam = blueCount < redCount ? 'blue' : 'red';
          let role: Role = 'operative';
          if (pub.meta.status !== 'playing') {
            const target = team === 'red' ? red : blue;
            if (!target.spymaster) role = 'spymaster';
          }
          pub.players[uid] = {
            uid,
            name,
            team,
            role,
            online: true,
            joinedAt: Date.now(),
            avatar,
          };
        }
        break;
      }

      case 'updateSeat': {
        if (pub.meta.status === 'playing') {
          throw new Error('Teams and roles are locked while a match is in progress.');
        }
        const uid = String(payload.uid);
        const team = payload.team as SeatTeam;
        const role = (team === 'spectator' ? 'operative' : payload.role) as Role;
        const player = pub.players[uid];
        if (!player) throw new Error('Player not found.');
        if (role === 'spymaster' && (team === 'red' || team === 'blue')) {
          const existingSm = getTeamPlayers(pub.players, team).spymaster;
          if (existingSm && existingSm.uid !== uid) {
            throw new Error(`${team === 'red' ? 'Red' : 'Blue'} Spymaster seat is already taken.`);
          }
        }
        player.team = team;
        player.role = role;
        player.online = true;
        break;
      }

      case 'updatePacks': {
        pub.meta.packIds = sanitizePackIds(payload.packIds as PackId[]);
        pub.meta.updatedAt = Date.now();
        break;
      }

      case 'startGame': {
        const actorUid = String(payload.actorUid);
        const ready = canStartMatch(pub.players);
        if (!ready.ok) throw new Error(ready.reason ?? 'Cannot start yet.');
        const actor = pub.players[actorUid];
        if (!actor) throw new Error('Player not found.');
        if (actor.role === 'spymaster' || pub.meta.hostUid === actorUid) {
          this.dealBoard(record, pub.meta.packIds);
        } else {
          throw new Error('Only a Spymaster or the Host can start the mission.');
        }
        break;
      }

      case 'submitClue': {
        const spymaster = pub.players[String(payload.spymasterUid)];
        if (!spymaster) throw new Error('Player not found.');
        const res = applyClue(
          pub,
          String(payload.word),
          Number(payload.count),
          spymaster,
          Date.now(),
        );
        if (!res.ok) throw new Error(res.error);
        pub.meta = res.value.nextMeta;
        pub.clues[res.value.clueEntry.id] = res.value.clueEntry;
        pub.votes = {};
        break;
      }

      case 'toggleVote': {
        const uid = String(payload.uid);
        const idx = String(payload.cardIndex);
        const map = pub.votes[idx] ?? {};
        if (map[uid]) {
          delete map[uid];
        } else {
          map[uid] = true;
        }
        pub.votes[idx] = map;
        break;
      }

      case 'lockGuess': {
        const uid = String(payload.uid);
        const cardIndex = Number(payload.cardIndex);
        const player = pub.players[uid];
        if (!player || player.role !== 'operative' || player.team !== pub.meta.currentTurn) {
          throw new Error('Only active-team Operatives can lock in a guess.');
        }
        if (pub.meta.status !== 'playing' || pub.meta.phase !== 'guess') {
          throw new Error('Guesses are only allowed during the guessing phase.');
        }
        if (pub.revealed[String(cardIndex)]) {
          throw new Error('That card has already been revealed.');
        }
        const pending: PendingGuess = {
          cardIndex,
          byUid: uid,
          byName: player.name,
          team: player.team,
          timestamp: Date.now(),
        };
        pub.pendingGuess = pending;
        break;
      }

      case 'cancelPendingGuess': {
        const uid = String(payload.uid);
        if (pub.pendingGuess?.byUid === uid) {
          pub.pendingGuess = null;
        }
        break;
      }

      case 'resolvePendingGuess': {
        const spymaster = pub.players[String(payload.spymasterUid)];
        if (!spymaster || spymaster.role !== 'spymaster' || !pub.pendingGuess || !record.secretState) {
          return;
        }
        const res = resolveGuess(pub, record.secretState.keycard, pub.pendingGuess, Date.now());
        if (!res.ok) {
          pub.pendingGuess = null;
          break;
        }
        pub.meta = res.value.nextMeta;
        pub.scores = res.value.nextScores;
        if (res.value.nextMeta.status === 'finished' && res.value.nextMeta.winner) {
          pub.series = applySeriesWin(pub.series, res.value.nextMeta.winner);
        }
        pub.revealed[String(pub.pendingGuess.cardIndex)] = res.value.revealedColor;
        if (res.value.clueId && pub.clues[res.value.clueId]) {
          const entry = pub.clues[res.value.clueId]!;
          entry.guesses = [...(entry.guesses ?? []), res.value.guessRecord];
        }
        pub.votes = {};
        pub.pendingGuess = null;
        break;
      }

      case 'endTurn': {
        const actor = pub.players[String(payload.uid)];
        if (!actor) throw new Error('Player not found.');
        const res = applyEndTurn(pub, actor, Date.now());
        if (!res.ok) throw new Error(res.error);
        pub.meta = res.value;
        pub.votes = {};
        break;
      }

      case 'requestReroll': {
        const actor = pub.players[String(payload.uid)];
        if (!actor) throw new Error('Player not found.');
        if (pub.rerollRequest) {
          throw new Error('A deck refresh request is already pending.');
        }
        pub.rerollRequest = createRerollRequest(
          actor,
          payload.packIds as PackId[],
          Date.now(),
        );
        break;
      }

      case 'respondReroll': {
        const approve = Boolean(payload.approve);
        if (!pub.rerollRequest) return;
        if (!approve) {
          pub.rerollRequest = null;
          break;
        }
        const spymaster = pub.players[String(payload.spymasterUid)];
        if (!spymaster) throw new Error('Player not found.');
        const res = applyRerollApproval(pub.rerollRequest, spymaster);
        if (!res.ok) throw new Error(res.error);
        if (res.value.hasConsensus) {
          this.dealBoard(record, res.value.nextRequest.packIds);
        } else {
          pub.rerollRequest = res.value.nextRequest;
        }
        break;
      }

      case 'returnToLobby': {
        pub.meta.status = 'lobby';
        pub.meta.winner = null;
        pub.meta.winReason = null;
        pub.meta.startRequestedAt = null;
        pub.meta.updatedAt = Date.now();
        pub.votes = {};
        pub.pendingGuess = null;
        pub.rerollRequest = null;
        break;
      }

      case 'leaveRoom': {
        const player = pub.players[String(payload.uid)];
        if (player) {
          player.online = false;
        }
        break;
      }

      case 'updateAvatar': {
        const player = pub.players[String(payload.uid)];
        const avatar = sanitizeAvatar(payload.avatar);
        if (player && avatar) player.avatar = avatar;
        break;
      }

      case 'updateCustomWords': {
        pub.customWords = sanitizeCustomWords(payload.words as string[]);
        break;
      }

      case 'updateSeriesLength': {
        const length = payload.length === 0 || payload.length === 5 ? payload.length : 3;
        pub.series = { redWins: 0, blueWins: 0, length };
        break;
      }

      case 'resetSeries': {
        pub.series = { ...pub.series, redWins: 0, blueWins: 0 };
        break;
      }

      case 'sendReaction': {
        const uid = String(payload.uid);
        const value = String(payload.value);
        if (!pub.players[uid] || !getReaction(value)) return;
        const now = Date.now();
        pub.reactions = { ...pub.reactions, [uid]: { id: `${uid.slice(0, 8)}_${now}`, value, ts: now } };
        break;
      }

      default:
        break;
    }

    this.broadcastState(code);
  }

  async createRoom(
    hostName: string,
    packIds: PackId[],
    avatar?: string | null,
  ): Promise<{ code: string; uid: string }> {
    const nameRes = validateDisplayName(hostName);
    if (!nameRes.ok) throw new Error(nameRes.error);

    const code = generateRoomCode();
    const now = Date.now();
    const hostPlayer: Player = {
      uid: this.tabUid,
      name: nameRes.value,
      team: 'red',
      role: 'spymaster',
      online: true,
      joinedAt: now,
      avatar: sanitizeAvatar(avatar),
    };

    const record: LocalRoomRecord = {
      publicState: {
        meta: {
          code,
          hostUid: this.tabUid,
          status: 'lobby',
          packIds: sanitizePackIds(packIds),
          startingTeam: 'red',
          currentTurn: 'red',
          phase: 'clue',
          guessesRemaining: 0,
          guessesMadeThisTurn: 0,
          turnNumber: 1,
          boardVersion: 0,
          winner: null,
          winReason: null,
          startRequestedAt: null,
          createdAt: now,
          updatedAt: now,
        },
        scores: { redRemaining: 0, blueRemaining: 0 },
        players: { [this.tabUid]: hostPlayer },
        words: [],
        revealed: {},
        votes: {},
        pendingGuess: null,
        clues: {},
        rerollRequest: null,
        series: { redWins: 0, blueWins: 0, length: 3 },
        customWords: [],
        reactions: {},
      },
      secretState: null,
    };

    this.ownedRooms.set(code, record);
    this.broadcastState(code);
    return { code, uid: this.tabUid };
  }

  async joinRoom(codeRaw: string, playerName: string, avatar?: string | null): Promise<{ uid: string }> {
    const codeRes = validateRoomCode(codeRaw);
    if (!codeRes.ok) throw new Error(codeRes.error);
    const nameRes = validateDisplayName(playerName);
    if (!nameRes.ok) throw new Error(nameRes.error);

    await this.dispatch(codeRes.value, 'join', {
      uid: this.tabUid,
      name: nameRes.value,
      avatar: sanitizeAvatar(avatar),
    });
    return { uid: this.tabUid };
  }

  updateAvatar(code: string, uid: string, avatar: string): Promise<void> {
    return this.dispatch(code, 'updateAvatar', { uid, avatar });
  }

  updateCustomWords(code: string, words: string[]): Promise<void> {
    return this.dispatch(code, 'updateCustomWords', { words });
  }

  updateSeriesLength(code: string, length: SeriesLength): Promise<void> {
    return this.dispatch(code, 'updateSeriesLength', { length });
  }

  resetSeries(code: string): Promise<void> {
    return this.dispatch(code, 'resetSeries', {});
  }

  sendReaction(code: string, uid: string, reactionId: string): Promise<void> {
    return this.dispatch(code, 'sendReaction', { uid, value: reactionId });
  }

  subscribeRoom(
    codeRaw: string,
    uid: string,
    onChange: (snapshot: RoomSnapshot) => void,
    _onError: (message: string) => void,
  ): () => void {
    const code = codeRaw.toUpperCase();
    let set = this.listeners.get(code);
    if (!set) {
      set = new Set();
      this.listeners.set(code, set);
    }
    set.add(onChange);

    const existing = this.ownedRooms.get(code) ?? this.cachedRooms.get(code);
    if (existing) {
      onChange(this.getSnapshotForUser(existing, uid));
    } else {
      this.channel?.postMessage({
        type: 'REQUEST_SYNC',
        code,
        senderId: this.tabUid,
      } satisfies BroadcastMessage);
    }

    return () => {
      this.listeners.get(code)?.delete(onChange);
    };
  }

  updateSeat(code: string, uid: string, team: SeatTeam, role: Role): Promise<void> {
    return this.dispatch(code, 'updateSeat', { uid, team, role });
  }

  updatePacks(code: string, packIds: PackId[]): Promise<void> {
    return this.dispatch(code, 'updatePacks', { packIds });
  }

  startGame(code: string, actorUid: string): Promise<void> {
    return this.dispatch(code, 'startGame', { actorUid });
  }

  fulfillStartRequest(code: string, spymasterUid: string): Promise<void> {
    return this.dispatch(code, 'startGame', { actorUid: spymasterUid });
  }

  submitClue(code: string, spymasterUid: string, word: string, count: number): Promise<void> {
    return this.dispatch(code, 'submitClue', { spymasterUid, word, count });
  }

  toggleVote(code: string, uid: string, cardIndex: number): Promise<void> {
    return this.dispatch(code, 'toggleVote', { uid, cardIndex });
  }

  lockGuess(code: string, uid: string, cardIndex: number): Promise<void> {
    return this.dispatch(code, 'lockGuess', { uid, cardIndex });
  }

  cancelPendingGuess(code: string, uid: string): Promise<void> {
    return this.dispatch(code, 'cancelPendingGuess', { uid });
  }

  resolvePendingGuess(code: string, spymasterUid: string): Promise<void> {
    return this.dispatch(code, 'resolvePendingGuess', { spymasterUid });
  }

  endTurn(code: string, uid: string): Promise<void> {
    return this.dispatch(code, 'endTurn', { uid });
  }

  requestReroll(code: string, uid: string, packIds: PackId[]): Promise<void> {
    return this.dispatch(code, 'requestReroll', { uid, packIds });
  }

  respondReroll(code: string, spymasterUid: string, approve: boolean): Promise<void> {
    return this.dispatch(code, 'respondReroll', { spymasterUid, approve });
  }

  returnToLobby(code: string, uid: string): Promise<void> {
    return this.dispatch(code, 'returnToLobby', { uid });
  }

  leaveRoom(code: string, uid: string): Promise<void> {
    return this.dispatch(code, 'leaveRoom', { uid });
  }
}
