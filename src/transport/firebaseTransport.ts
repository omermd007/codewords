import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  indexedDBLocalPersistence,
  initializeAuth,
  inMemoryPersistence,
  setPersistence,
  signInAnonymously,
  type Auth,
} from 'firebase/auth';
import {
  forceWebSockets,
  get,
  getDatabase,
  goOffline,
  goOnline,
  onDisconnect,
  onValue,
  ref,
  remove,
  runTransaction,
  set,
  update,
  type Database,
} from 'firebase/database';
import { generateRoomCode } from '../engine/crypto';
import { applySeriesWin, getReaction, sanitizeAvatar, sanitizeSeries } from '../engine/extras';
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
import { getFirebaseOptionsFromEnv } from './firebaseConfig';
import type { AuthUser, RoomTransport } from './types';

function normalizePublicState(raw: unknown): RoomPublicState | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const data = raw as Partial<RoomPublicState>;
  if (!data.meta || typeof data.meta.code !== 'string') {
    return null;
  }

  return {
    meta: {
      code: data.meta.code,
      hostUid: data.meta.hostUid ?? '',
      status: data.meta.status ?? 'lobby',
      packIds: sanitizePackIds(data.meta.packIds),
      startingTeam: data.meta.startingTeam ?? 'red',
      currentTurn: data.meta.currentTurn ?? 'red',
      phase: data.meta.phase ?? 'clue',
      guessesRemaining:
        typeof data.meta.guessesRemaining === 'number' ? data.meta.guessesRemaining : 0,
      guessesMadeThisTurn:
        typeof data.meta.guessesMadeThisTurn === 'number' ? data.meta.guessesMadeThisTurn : 0,
      turnNumber: typeof data.meta.turnNumber === 'number' ? data.meta.turnNumber : 1,
      boardVersion: typeof data.meta.boardVersion === 'number' ? data.meta.boardVersion : 0,
      winner: data.meta.winner ?? null,
      winReason: data.meta.winReason ?? null,
      startRequestedAt:
        typeof data.meta.startRequestedAt === 'number' ? data.meta.startRequestedAt : null,
      createdAt: typeof data.meta.createdAt === 'number' ? data.meta.createdAt : Date.now(),
      updatedAt: typeof data.meta.updatedAt === 'number' ? data.meta.updatedAt : Date.now(),
    },
    scores: {
      redRemaining: data.scores?.redRemaining ?? 0,
      blueRemaining: data.scores?.blueRemaining ?? 0,
    },
    players: data.players ?? {},
    words: Array.isArray(data.words) ? data.words : [],
    revealed: data.revealed ?? {},
    votes: data.votes ?? {},
    pendingGuess: data.pendingGuess ?? null,
    clues: data.clues ?? {},
    rerollRequest: data.rerollRequest
      ? {
          ...data.rerollRequest,
          packIds: sanitizePackIds(data.rerollRequest.packIds),
        }
      : null,
    series: sanitizeSeries(data.series),
    customWords: Array.isArray(data.customWords) ? sanitizeCustomWords(data.customWords) : [],
    reactions: data.reactions ?? {},
  };
}

function normalizeSecretState(raw: unknown): RoomSecretState | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const data = raw as Partial<RoomSecretState>;
  if (!Array.isArray(data.keycard) || data.keycard.length !== 25) {
    return null;
  }
  return {
    boardVersion: typeof data.boardVersion === 'number' ? data.boardVersion : 1,
    keycard: data.keycard,
  };
}

const AUTH_READY_TIMEOUT_MS = 3500;
const NETWORK_TIMEOUT_MS = 12000;
const CONNECTION_TIMEOUT_MSG =
  'Connection timed out. Check your internet, disable any VPN/ad-blocker, or open this link directly in Chrome, then try again.';

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(message));
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer !== null) {
      clearTimeout(timer);
    }
  });
}

export class FirebaseRoomTransport implements RoomTransport {
  readonly mode = 'firebase' as const;
  private app: FirebaseApp | null = null;
  private auth: Auth | null = null;
  private db: Database | null = null;
  private authInFlight: Promise<AuthUser> | null = null;
  private lifecycleBound = false;

  private ensureInit(): { auth: Auth; db: Database } {
    if (this.auth && this.db) {
      return { auth: this.auth, db: this.db };
    }
    const options = getFirebaseOptionsFromEnv();
    if (!options) {
      throw new Error('Firebase configuration is missing. Check your environment variables.');
    }
    this.app = getApps().length > 0 ? getApp() : initializeApp(options);

    // Prefer IndexedDB -> localStorage -> sessionStorage -> inMemory so Android
    // in-app WebViews or restricted private tabs never wedge auth persistence.
    try {
      this.auth = initializeAuth(this.app, {
        persistence: [
          indexedDBLocalPersistence,
          browserLocalPersistence,
          browserSessionPersistence,
          inMemoryPersistence,
        ],
      });
    } catch {
      this.auth = getAuth(this.app);
    }

    // Always use WSS instead of legacy JSONP/iframe BrowserPollConnection, which
    // triggers on Android in-app browsers (in-memory storage) or transient mobile
    // drops and gets silently blocked by our strict script-src 'self' CSP.
    try {
      forceWebSockets();
    } catch {
      // Safe to ignore if transport was already initialized
    }

    this.db = getDatabase(this.app);
    this.bindMobileLifecycle(this.db);
    return { auth: this.auth, db: this.db };
  }

  private bindMobileLifecycle(db: Database): void {
    if (this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.lifecycleBound = true;
    const nudgeOnline = () => {
      if (document.visibilityState === 'visible') {
        try {
          goOnline(db);
        } catch {
          // Ignore transient reconnect errors
        }
      }
    };
    window.addEventListener('online', nudgeOnline);
    document.addEventListener('visibilitychange', nudgeOnline);
  }

  private async runDbOp<T>(db: Database, op: () => Promise<T>): Promise<T> {
    try {
      goOnline(db);
    } catch {
      // Ignore
    }
    try {
      return await withTimeout(op(), NETWORK_TIMEOUT_MS, CONNECTION_TIMEOUT_MSG);
    } catch (err) {
      if (err instanceof Error && err.message === CONNECTION_TIMEOUT_MSG) {
        // Cycle the RTDB socket so the user's retry starts cleanly instead of
        // waiting on a half-open mobile WebSocket.
        try {
          goOffline(db);
          goOnline(db);
        } catch {
          // Ignore
        }
      }
      throw err;
    }
  }

  async ensureAuth(): Promise<AuthUser> {
    const { auth } = this.ensureInit();
    if (auth.currentUser) {
      return { uid: auth.currentUser.uid };
    }
    if (this.authInFlight) {
      return this.authInFlight;
    }

    const flow = (async (): Promise<AuthUser> => {
      // Wait briefly for persisted anonymous session before minting a new UID,
      // but never let a wedged mobile IndexedDB hang indefinitely.
      if (typeof auth.authStateReady === 'function') {
        try {
          await withTimeout(auth.authStateReady(), AUTH_READY_TIMEOUT_MS, 'auth_ready_timeout');
        } catch {
          // Fall through to sign-in / in-memory fallback
        }
      }
      if (auth.currentUser) {
        return { uid: auth.currentUser.uid };
      }

      try {
        const cred = await withTimeout(
          signInAnonymously(auth),
          NETWORK_TIMEOUT_MS,
          CONNECTION_TIMEOUT_MSG,
        );
        return { uid: cred.user.uid };
      } catch (firstErr) {
        // On some Android WebViews, IndexedDB persistence stalls or throws
        // storage errors. Fall back to in-memory persistence and retry once.
        const msg = firstErr instanceof Error ? firstErr.message : '';
        const shouldFallbackMemory =
          msg === CONNECTION_TIMEOUT_MSG ||
          msg.includes('storage') ||
          msg.includes('indexedDB') ||
          msg.includes('web-storage-unsupported');
        if (!shouldFallbackMemory) {
          throw firstErr;
        }
        try {
          await setPersistence(auth, inMemoryPersistence);
          const cred = await withTimeout(
            signInAnonymously(auth),
            NETWORK_TIMEOUT_MS,
            CONNECTION_TIMEOUT_MSG,
          );
          return { uid: cred.user.uid };
        } catch {
          throw firstErr;
        }
      }
    })();

    this.authInFlight = flow.finally(() => {
      this.authInFlight = null;
    });
    return this.authInFlight;
  }

  async createRoom(
    hostName: string,
    packIds: PackId[],
    avatar?: string | null,
  ): Promise<{ code: string; uid: string }> {
    const nameRes = validateDisplayName(hostName);
    if (!nameRes.ok) {
      throw new Error(nameRes.error);
    }
    const { uid } = await this.ensureAuth();
    const { db } = this.ensureInit();
    const cleanPacks = sanitizePackIds(packIds);

    let code = '';
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidate = generateRoomCode();
      const snap = await this.runDbOp(db, () => get(ref(db, `rooms/${candidate}/public/meta`)));
      if (!snap.exists()) {
        code = candidate;
        break;
      }
    }
    if (!code) {
      throw new Error('Could not allocate a unique room code. Please try again.');
    }

    const now = Date.now();
    const hostPlayer: Player = {
      uid,
      name: nameRes.value,
      team: 'red',
      role: 'spymaster',
      online: true,
      joinedAt: now,
      avatar: sanitizeAvatar(avatar),
    };

    const initialPublic: RoomPublicState = {
      meta: {
        code,
        hostUid: uid,
        status: 'lobby',
        packIds: cleanPacks,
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
      players: { [uid]: hostPlayer },
      words: [],
      revealed: {},
      votes: {},
      pendingGuess: null,
      clues: {},
      rerollRequest: null,
      series: { redWins: 0, blueWins: 0, length: 3 },
      customWords: [],
      reactions: {},
    };

    // Multi-path write so each child is checked by its own security rule.
    await this.runDbOp(db, () =>
      update(ref(db, `rooms/${code}/public`), {
        meta: initialPublic.meta,
        [`players/${uid}`]: hostPlayer,
      }),
    );
    await this.runDbOp(db, () =>
      update(ref(db, `rooms/${code}/public`), { series: initialPublic.series }),
    );
    return { code, uid };
  }

  async joinRoom(codeRaw: string, playerName: string, avatar?: string | null): Promise<{ uid: string }> {
    const codeRes = validateRoomCode(codeRaw);
    if (!codeRes.ok) {
      throw new Error(codeRes.error);
    }
    const nameRes = validateDisplayName(playerName);
    if (!nameRes.ok) {
      throw new Error(nameRes.error);
    }

    const { uid } = await this.ensureAuth();
    const { db } = this.ensureInit();
    const code = codeRes.value;

    const pubSnap = await this.runDbOp(db, () => get(ref(db, `rooms/${code}/public`)));
    const publicState = normalizePublicState(pubSnap.val());
    if (!publicState) {
      throw new Error('Room not found. Double-check the 6-character room code.');
    }

    const existing = publicState.players[uid];
    if (existing) {
      await this.runDbOp(db, () =>
        update(ref(db, `rooms/${code}/public/players/${uid}`), {
          name: nameRes.value,
          online: true,
          avatar: sanitizeAvatar(avatar) ?? existing.avatar ?? null,
        }),
      );
      return { uid };
    }

    const red = getTeamPlayers(publicState.players, 'red');
    const blue = getTeamPlayers(publicState.players, 'blue');
    const redCount = (red.spymaster ? 1 : 0) + red.operatives.length;
    const blueCount = (blue.spymaster ? 1 : 0) + blue.operatives.length;
    const assignedTeam: SeatTeam = blueCount < redCount ? 'blue' : 'red';

    let assignedRole: Role = 'operative';
    if (publicState.meta.status !== 'playing') {
      const targetTeam = assignedTeam === 'red' ? red : blue;
      if (!targetTeam.spymaster) {
        assignedRole = 'spymaster';
      }
    }

    const newPlayer: Player = {
      uid,
      name: nameRes.value,
      team: assignedTeam,
      role: assignedRole,
      online: true,
      joinedAt: Date.now(),
      avatar: sanitizeAvatar(avatar),
    };

    await this.runDbOp(db, () => set(ref(db, `rooms/${code}/public/players/${uid}`), newPlayer));
    return { uid };
  }

  subscribeRoom(
    codeRaw: string,
    uid: string,
    onChange: (snapshot: RoomSnapshot) => void,
    onError: (message: string) => void,
  ): () => void {
    const { db } = this.ensureInit();
    const code = codeRaw.toUpperCase();

    let currentPublic: RoomPublicState | null = null;
    let currentSecret: RoomSecretState | null = null;
    let secretUnsub: (() => void) | null = null;
    let watchingSecret = false;

    const emit = () => {
      onChange({ publicState: currentPublic, secretState: currentSecret });
    };

    const detachSecret = () => {
      if (secretUnsub) {
        secretUnsub();
        secretUnsub = null;
      }
      watchingSecret = false;
      currentSecret = null;
    };

    const syncSecretSubscription = (pub: RoomPublicState | null) => {
      const me = pub?.players[uid];
      const eligible = Boolean(
        pub && (me?.role === 'spymaster' || pub.meta.status === 'finished'),
      );

      if (eligible && !watchingSecret) {
        watchingSecret = true;
        secretUnsub = onValue(
          ref(db, `rooms/${code}/secret`),
          (snap) => {
            currentSecret = normalizeSecretState(snap.val());
            emit();
          },
          () => {
            // Permission may transition transiently during seat updates; detach cleanly.
            detachSecret();
            emit();
          },
        );
      } else if (!eligible && watchingSecret) {
        detachSecret();
      }
    };

    const pubUnsub = onValue(
      ref(db, `rooms/${code}/public`),
      (snap) => {
        currentPublic = normalizePublicState(snap.val());
        syncSecretSubscription(currentPublic);
        emit();
      },
      () => {
        onError('Unable to sync room state. Check your connection or Firebase rules.');
      },
    );

    const playerOnlineRef = ref(db, `rooms/${code}/public/players/${uid}/online`);
    const connUnsub = onValue(ref(db, '.info/connected'), (snap) => {
      if (snap.val() === true && currentPublic?.players[uid]) {
        void onDisconnect(playerOnlineRef).set(false);
        void set(playerOnlineRef, true);
      }
    });

    return () => {
      pubUnsub();
      connUnsub();
      detachSecret();
    };
  }

  async updateSeat(code: string, uid: string, team: SeatTeam, role: Role): Promise<void> {
    const { db } = this.ensureInit();
    const pubSnap = await get(ref(db, `rooms/${code}/public`));
    const pub = normalizePublicState(pubSnap.val());
    if (!pub) {
      throw new Error('Room not found.');
    }
    if (pub.meta.status === 'playing') {
      throw new Error('Teams and roles are locked while a match is in progress.');
    }
    const player = pub.players[uid];
    if (!player) {
      throw new Error('You are not registered in this room.');
    }

    const effectiveRole: Role = team === 'spectator' ? 'operative' : role;
    if (effectiveRole === 'spymaster' && (team === 'red' || team === 'blue')) {
      const existingSm = getTeamPlayers(pub.players, team).spymaster;
      if (existingSm && existingSm.uid !== uid) {
        throw new Error(`${team === 'red' ? 'Red' : 'Blue'} Spymaster seat is already taken.`);
      }
    }

    await update(ref(db, `rooms/${code}/public/players/${uid}`), {
      team,
      role: effectiveRole,
      online: true,
    });
  }

  async updatePacks(code: string, packIds: PackId[]): Promise<void> {
    const { db } = this.ensureInit();
    const clean = sanitizePackIds(packIds);
    await update(ref(db, `rooms/${code}/public/meta`), {
      packIds: clean,
      updatedAt: Date.now(),
    });
  }

  private async dealBoard(
    code: string,
    pub: RoomPublicState,
    packIds: PackId[],
  ): Promise<void> {
    const { db } = this.ensureInit();
    const board = createBoard(packIds, pub.words, undefined, pub.customWords);
    const now = Date.now();
    const nextVersion = pub.meta.boardVersion + 1;

    const nextMeta = {
      ...pub.meta,
      status: 'playing' as const,
      packIds: sanitizePackIds(packIds),
      startingTeam: board.startingTeam,
      currentTurn: board.startingTeam,
      phase: 'clue' as const,
      guessesRemaining: 0,
      guessesMadeThisTurn: 0,
      turnNumber: 1,
      boardVersion: nextVersion,
      winner: null,
      winReason: null,
      startRequestedAt: null,
      updatedAt: now,
    };

    const updates: Record<string, unknown> = {
      'secret/boardVersion': nextVersion,
      'secret/keycard': board.keycard,
      'public/meta': nextMeta,
      'public/scores': board.scores,
      'public/words': board.words,
      'public/revealed': null,
      'public/votes': null,
      'public/pendingGuess': null,
      'public/clues': null,
      'public/rerollRequest': null,
    };

    await update(ref(db, `rooms/${code}`), updates);
  }

  async startGame(code: string, actorUid: string): Promise<void> {
    const { db } = this.ensureInit();
    const pubSnap = await get(ref(db, `rooms/${code}/public`));
    const pub = normalizePublicState(pubSnap.val());
    if (!pub) {
      throw new Error('Room not found.');
    }

    const ready = canStartMatch(pub.players);
    if (!ready.ok) {
      throw new Error(ready.reason ?? 'Cannot start game yet.');
    }

    const actor = pub.players[actorUid];
    if (!actor) {
      throw new Error('Player not found in room.');
    }

    if (actor.role === 'spymaster') {
      await this.dealBoard(code, pub, pub.meta.packIds);
    } else if (pub.meta.hostUid === actorUid) {
      await update(ref(db, `rooms/${code}/public/meta`), {
        startRequestedAt: Date.now(),
        updatedAt: Date.now(),
      });
    } else {
      throw new Error('Only a Spymaster or the Host can start the mission.');
    }
  }

  async fulfillStartRequest(code: string, spymasterUid: string): Promise<void> {
    const { db } = this.ensureInit();
    const reqRef = ref(db, `rooms/${code}/public/meta/startRequestedAt`);
    const tx = await runTransaction(reqRef, (current) => {
      if (typeof current !== 'number') {
        return; // Abort: already handled
      }
      return null;
    });
    if (!tx.committed) {
      return;
    }

    const pubSnap = await get(ref(db, `rooms/${code}/public`));
    const pub = normalizePublicState(pubSnap.val());
    if (!pub || pub.meta.status === 'playing') {
      return;
    }
    const actor = pub.players[spymasterUid];
    if (!actor || actor.role !== 'spymaster') {
      return;
    }
    await this.dealBoard(code, pub, pub.meta.packIds);
  }

  async submitClue(
    code: string,
    spymasterUid: string,
    word: string,
    count: number,
  ): Promise<void> {
    const { db } = this.ensureInit();
    const pubSnap = await get(ref(db, `rooms/${code}/public`));
    const pub = normalizePublicState(pubSnap.val());
    if (!pub) {
      throw new Error('Room not found.');
    }
    const spymaster = pub.players[spymasterUid];
    if (!spymaster) {
      throw new Error('Player not found.');
    }

    const res = applyClue(pub, word, count, spymaster, Date.now());
    if (!res.ok) {
      throw new Error(res.error);
    }

    await update(ref(db, `rooms/${code}/public`), {
      meta: res.value.nextMeta,
      [`clues/${res.value.clueEntry.id}`]: res.value.clueEntry,
      votes: null,
    });
  }

  async toggleVote(code: string, uid: string, cardIndex: number): Promise<void> {
    const { db } = this.ensureInit();
    const voteRef = ref(db, `rooms/${code}/public/votes/${cardIndex}/${uid}`);
    const snap = await get(voteRef);
    if (snap.exists()) {
      await remove(voteRef);
    } else {
      await set(voteRef, true);
    }
  }

  async lockGuess(code: string, uid: string, cardIndex: number): Promise<void> {
    const { db } = this.ensureInit();
    const pubSnap = await get(ref(db, `rooms/${code}/public`));
    const pub = normalizePublicState(pubSnap.val());
    if (!pub) {
      throw new Error('Room not found.');
    }
    const player = pub.players[uid];
    if (
      !player ||
      player.role !== 'operative' ||
      player.team !== pub.meta.currentTurn
    ) {
      throw new Error('Only active-team Operatives can lock in a guess.');
    }
    if (pub.meta.status !== 'playing' || pub.meta.phase !== 'guess') {
      throw new Error('Guesses are only allowed during the guessing phase.');
    }
    if (pub.revealed[String(cardIndex)]) {
      throw new Error('That card has already been revealed.');
    }
    if (pub.pendingGuess) {
      throw new Error('Another guess is currently being revealed.');
    }

    const pending: PendingGuess = {
      cardIndex,
      byUid: uid,
      byName: player.name,
      team: player.team,
      timestamp: Date.now(),
    };
    await set(ref(db, `rooms/${code}/public/pendingGuess`), pending);
  }

  async cancelPendingGuess(code: string, uid: string): Promise<void> {
    const { db } = this.ensureInit();
    const snap = await get(ref(db, `rooms/${code}/public/pendingGuess`));
    const pending = snap.val() as PendingGuess | null;
    if (pending && pending.byUid === uid) {
      await remove(ref(db, `rooms/${code}/public/pendingGuess`));
    }
  }

  async resolvePendingGuess(code: string, spymasterUid: string): Promise<void> {
    const { db } = this.ensureInit();
    const secretSnap = await get(ref(db, `rooms/${code}/secret`));
    const secret = normalizeSecretState(secretSnap.val());
    if (!secret) {
      return;
    }

    const pubRef = ref(db, `rooms/${code}/public`);
    await runTransaction(pubRef, (raw) => {
      const pub = normalizePublicState(raw);
      if (!pub || !pub.pendingGuess) {
        return; // Abort cleanly: nothing to resolve
      }
      const sm = pub.players[spymasterUid];
      if (!sm || sm.role !== 'spymaster') {
        return;
      }

      const res = resolveGuess(pub, secret.keycard, pub.pendingGuess, Date.now());
      if (!res.ok) {
        return {
          ...pub,
          pendingGuess: null,
        };
      }

      const nextRevealed = {
        ...pub.revealed,
        [String(pub.pendingGuess.cardIndex)]: res.value.revealedColor,
      };

      const nextClues = { ...pub.clues };
      if (res.value.clueId && nextClues[res.value.clueId]) {
        const entry = nextClues[res.value.clueId]!;
        nextClues[res.value.clueId] = {
          ...entry,
          guesses: [...(entry.guesses ?? []), res.value.guessRecord],
        };
      }

      const finishedWinner =
        res.value.nextMeta.status === 'finished' ? res.value.nextMeta.winner : null;

      return {
        ...pub,
        meta: res.value.nextMeta,
        scores: res.value.nextScores,
        revealed: nextRevealed,
        votes: null,
        pendingGuess: null,
        clues: nextClues,
        series: finishedWinner ? applySeriesWin(pub.series, finishedWinner) : pub.series,
      };
    });
  }

  async endTurn(code: string, uid: string): Promise<void> {
    const { db } = this.ensureInit();
    const pubSnap = await get(ref(db, `rooms/${code}/public`));
    const pub = normalizePublicState(pubSnap.val());
    if (!pub) {
      throw new Error('Room not found.');
    }
    const actor = pub.players[uid];
    if (!actor) {
      throw new Error('Player not found.');
    }
    const res = applyEndTurn(pub, actor, Date.now());
    if (!res.ok) {
      throw new Error(res.error);
    }

    await update(ref(db, `rooms/${code}/public`), {
      meta: res.value,
      votes: null,
    });
  }

  async requestReroll(code: string, uid: string, packIds: PackId[]): Promise<void> {
    const { db } = this.ensureInit();
    const pubSnap = await get(ref(db, `rooms/${code}/public`));
    const pub = normalizePublicState(pubSnap.val());
    if (!pub) {
      throw new Error('Room not found.');
    }
    const actor = pub.players[uid];
    if (!actor) {
      throw new Error('Player not found.');
    }
    if (pub.rerollRequest) {
      throw new Error('A deck refresh request is already awaiting Spymasters.');
    }

    const req = createRerollRequest(actor, packIds, Date.now());
    await set(ref(db, `rooms/${code}/public/rerollRequest`), req);
  }

  async respondReroll(
    code: string,
    spymasterUid: string,
    approve: boolean,
  ): Promise<void> {
    const { db } = this.ensureInit();
    const pubSnap = await get(ref(db, `rooms/${code}/public`));
    const pub = normalizePublicState(pubSnap.val());
    if (!pub || !pub.rerollRequest) {
      return;
    }

    if (!approve) {
      await remove(ref(db, `rooms/${code}/public/rerollRequest`));
      return;
    }

    const spymaster = pub.players[spymasterUid];
    if (!spymaster) {
      throw new Error('Player not found.');
    }
    const res = applyRerollApproval(pub.rerollRequest, spymaster);
    if (!res.ok) {
      throw new Error(res.error);
    }

    if (res.value.hasConsensus) {
      await this.dealBoard(code, pub, res.value.nextRequest.packIds);
    } else {
      await set(ref(db, `rooms/${code}/public/rerollRequest`), res.value.nextRequest);
    }
  }

  async returnToLobby(code: string, uid: string): Promise<void> {
    const { db } = this.ensureInit();
    const pubSnap = await get(ref(db, `rooms/${code}/public`));
    const pub = normalizePublicState(pubSnap.val());
    if (!pub) {
      throw new Error('Room not found.');
    }
    const actor = pub.players[uid];
    if (!actor || (actor.uid !== pub.meta.hostUid && actor.role !== 'spymaster')) {
      throw new Error('Only the Host or a Spymaster can return the room to the lobby.');
    }

    await update(ref(db, `rooms/${code}/public`), {
      'meta/status': 'lobby',
      'meta/winner': null,
      'meta/winReason': null,
      'meta/startRequestedAt': null,
      'meta/updatedAt': Date.now(),
      votes: null,
      pendingGuess: null,
      rerollRequest: null,
    });
  }

  async leaveRoom(code: string, uid: string): Promise<void> {
    const { db } = this.ensureInit();
    await update(ref(db, `rooms/${code}/public/players/${uid}`), {
      online: false,
    });
  }

  async updateAvatar(code: string, uid: string, avatar: string): Promise<void> {
    const clean = sanitizeAvatar(avatar);
    if (!clean) throw new Error('Unknown avatar.');
    const { db } = this.ensureInit();
    await update(ref(db, `rooms/${code}/public/players/${uid}`), { avatar: clean });
  }

  async updateCustomWords(code: string, words: string[]): Promise<void> {
    const clean = sanitizeCustomWords(words);
    const { db } = this.ensureInit();
    await set(ref(db, `rooms/${code}/public/customWords`), clean.length > 0 ? clean : null);
  }

  async updateSeriesLength(code: string, length: SeriesLength): Promise<void> {
    const { db } = this.ensureInit();
    await set(ref(db, `rooms/${code}/public/series`), { redWins: 0, blueWins: 0, length });
  }

  async resetSeries(code: string): Promise<void> {
    const { db } = this.ensureInit();
    await update(ref(db, `rooms/${code}/public/series`), { redWins: 0, blueWins: 0 });
  }

  async sendReaction(code: string, uid: string, reactionId: string): Promise<void> {
    if (!getReaction(reactionId)) throw new Error('Unknown reaction.');
    const { db } = this.ensureInit();
    const now = Date.now();
    await set(ref(db, `rooms/${code}/public/reactions/${uid}`), {
      id: `${uid.slice(0, 8)}_${now}`,
      value: reactionId,
      ts: now,
    });
  }
}
