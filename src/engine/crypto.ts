import type { Team } from './types';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_LENGTH = 6;

function getCrypto(): Crypto {
  if (typeof globalThis.crypto?.getRandomValues !== 'function') {
    throw new Error('Secure cryptographic randomness is unavailable in this environment.');
  }
  return globalThis.crypto;
}

/**
 * Unbiased cryptographically secure random integer in [0, maxExclusive).
 * Uses rejection sampling over 32-bit unsigned integers to avoid modulo bias.
 */
export function secureRandomInt(maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new RangeError('maxExclusive must be a positive integer.');
  }
  if (maxExclusive === 1) {
    return 0;
  }

  const cryptoObj = getCrypto();
  const maxUint32 = 0x100000000;
  const limit = maxUint32 - (maxUint32 % maxExclusive);
  const buf = new Uint32Array(1);

  while (true) {
    cryptoObj.getRandomValues(buf);
    const value = buf[0] ?? 0;
    if (value < limit) {
      return value % maxExclusive;
    }
  }
}

/**
 * Unbiased Fisher-Yates shuffle backed by CSPRNG.
 */
export function secureShuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = secureRandomInt(i + 1);
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Generates a 6-character unambiguous room code (no 0/O or 1/I).
 */
export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
    const idx = secureRandomInt(ROOM_CODE_ALPHABET.length);
    code += ROOM_CODE_ALPHABET.charAt(idx);
  }
  return code;
}

/**
 * Generates an unpredictable hexadecimal identifier for non-auth client/event IDs.
 */
export function generateRandomId(prefix: string): string {
  const bytes = new Uint8Array(12);
  getCrypto().getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

export function pickStartingTeam(): Team {
  return secureRandomInt(2) === 0 ? 'red' : 'blue';
}
