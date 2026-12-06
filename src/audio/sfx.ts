/**
 * Synthesized game sound effects (Web Audio API).
 * No audio files are downloaded, so it works offline and needs no CSP media-src changes.
 */
import type { CardColor, Team } from '../engine/types';

export type SfxName =
  | 'click'
  | 'select'
  | 'deselect'
  | 'lock'
  | 'flip'
  | 'vote'
  | 'clue'
  | 'turn'
  | 'error'
  | 'join'
  | 'pop'
  | 'deal';

const MUTE_KEY = 'codeword_sfx_muted';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let muted = readMuted();
const listeners = new Set<(muted: boolean) => void>();

function readMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
  try {
    window.localStorage.setItem(MUTE_KEY, next ? '1' : '0');
  } catch {
    // ignore storage restrictions
  }
  if (master && ctx) {
    master.gain.setTargetAtTime(next ? 0 : 0.55, ctx.currentTime, 0.02);
  }
  listeners.forEach((cb) => cb(next));
}

export function subscribeMuted(cb: (muted: boolean) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 6;
    master.connect(comp);
    comp.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }
  return ctx;
}

/** Call from a user gesture to unlock audio on iOS/Android. */
export function unlockAudio(): void {
  getCtx();
}

function getNoise(c: AudioContext): AudioBuffer {
  if (!noiseBuffer) {
    const length = Math.floor(c.sampleRate * 1.5);
    noiseBuffer = c.createBuffer(1, length, c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    // Deterministic pseudo-noise (not security sensitive)
    let seed = 1337;
    for (let i = 0; i < length; i += 1) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      data[i] = (seed / 0x7fffffff) * 2 - 1;
    }
  }
  return noiseBuffer;
}

interface ToneOpts {
  freq: number;
  to?: number;
  dur: number;
  type?: OscillatorType;
  gain?: number;
  at?: number;
  attack?: number;
}

function tone({ freq, to, dur, type = 'sine', gain = 0.3, at = 0, attack = 0.005 }: ToneOpts): void {
  const c = getCtx();
  if (!c || !master || muted) return;
  const t0 = c.currentTime + at;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

interface NoiseOpts {
  dur: number;
  from: number;
  to: number;
  gain?: number;
  at?: number;
  q?: number;
  attack?: number;
}

function noise({ dur, from, to, gain = 0.25, at = 0, q = 1.2, attack }: NoiseOpts): void {
  const c = getCtx();
  if (!c || !master || muted) return;
  const t0 = c.currentTime + at;
  const src = c.createBufferSource();
  src.buffer = getNoise(c);
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + (attack ?? dur * 0.35));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

function vibrate(pattern: number | number[]): void {
  if (muted) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // ignore
  }
}

export function play(name: SfxName): void {
  if (muted) return;
  switch (name) {
    case 'click':
      // Pure mechanical button tap (no pitch sweep)
      noise({ dur: 0.009, from: 2600, to: 2200, gain: 0.28, q: 2.2, attack: 0.001 });
      tone({ freq: 170, dur: 0.018, type: 'sine', gain: 0.22, attack: 0.001 });
      vibrate(8);
      break;
    case 'select':
      // Crisp tactile card/avatar tap (no laser sweep)
      noise({ dur: 0.01, from: 3200, to: 2800, gain: 0.26, q: 2.0, attack: 0.001 });
      tone({ freq: 240, dur: 0.022, type: 'sine', gain: 0.2, attack: 0.001 });
      tone({ freq: 480, dur: 0.016, type: 'sine', gain: 0.08, at: 0.01, attack: 0.001 });
      vibrate(10);
      break;
    case 'deselect':
      tone({ freq: 760, to: 480, dur: 0.08, type: 'triangle', gain: 0.16 });
      break;
    case 'vote':
      tone({ freq: 980, to: 1300, dur: 0.06, type: 'sine', gain: 0.12 });
      break;
    case 'lock':
      tone({ freq: 330, dur: 0.07, type: 'square', gain: 0.12 });
      tone({ freq: 495, dur: 0.12, type: 'square', gain: 0.12, at: 0.07 });
      noise({ dur: 0.08, from: 3000, to: 1200, gain: 0.1, at: 0 });
      vibrate([18, 30, 18]);
      break;
    case 'flip':
      // Tension rise while the card lifts and wobbles…
      tone({ freq: 180, to: 420, dur: 0.6, type: 'triangle', gain: 0.07, attack: 0.15 });
      // …then a whoosh as it spins over.
      noise({ dur: 0.55, from: 500, to: 4200, gain: 0.32, at: 0.55, q: 0.9 });
      tone({ freq: 300, to: 900, dur: 0.4, type: 'sine', gain: 0.06, at: 0.6 });
      break;
    case 'clue':
      tone({ freq: 880, dur: 0.12, type: 'sine', gain: 0.18 });
      tone({ freq: 1320, dur: 0.22, type: 'sine', gain: 0.16, at: 0.1 });
      break;
    case 'turn':
      noise({ dur: 0.7, from: 300, to: 2400, gain: 0.22, q: 0.8 });
      tone({ freq: 523, dur: 0.18, type: 'triangle', gain: 0.16, at: 0.25 });
      tone({ freq: 784, dur: 0.3, type: 'triangle', gain: 0.16, at: 0.38 });
      break;
    case 'error':
      tone({ freq: 180, dur: 0.12, type: 'square', gain: 0.1 });
      tone({ freq: 150, dur: 0.16, type: 'square', gain: 0.1, at: 0.12 });
      vibrate(60);
      break;
    case 'join':
      tone({ freq: 660, dur: 0.08, type: 'triangle', gain: 0.14 });
      tone({ freq: 990, dur: 0.14, type: 'triangle', gain: 0.14, at: 0.08 });
      break;
    case 'pop':
      tone({ freq: 520, to: 1250, dur: 0.11, type: 'sine', gain: 0.2 });
      tone({ freq: 1560, dur: 0.06, type: 'triangle', gain: 0.06, at: 0.06 });
      break;
    case 'deal':
      for (let i = 0; i < 8; i += 1) {
        noise({ dur: 0.06, from: 2500, to: 1500, gain: 0.12, at: i * 0.06, q: 2 });
      }
      tone({ freq: 523, dur: 0.15, type: 'triangle', gain: 0.12, at: 0.5 });
      tone({ freq: 659, dur: 0.15, type: 'triangle', gain: 0.12, at: 0.62 });
      tone({ freq: 784, dur: 0.3, type: 'triangle', gain: 0.12, at: 0.74 });
      break;
  }
}

/** Card landing sting, relative to the viewer's team. */
export function playReveal(color: CardColor, viewerTeam: Team | null): void {
  if (muted) return;
  if (color === 'assassin') {
    noise({ dur: 0.9, from: 900, to: 120, gain: 0.45, q: 0.7 });
    tone({ freq: 110, to: 55, dur: 1.6, type: 'sawtooth', gain: 0.22, attack: 0.01 });
    tone({ freq: 116.5, to: 58, dur: 1.6, type: 'sawtooth', gain: 0.18, attack: 0.01 });
    tone({ freq: 233, to: 117, dur: 1.2, type: 'square', gain: 0.06, at: 0.05 });
    vibrate([120, 60, 220]);
    return;
  }
  if (color === 'neutral') {
    tone({ freq: 160, to: 70, dur: 0.32, type: 'sine', gain: 0.4 });
    tone({ freq: 330, to: 260, dur: 0.25, type: 'triangle', gain: 0.08, at: 0.05 });
    vibrate(40);
    return;
  }
  const good = viewerTeam === null ? true : color === viewerTeam;
  if (good) {
    // Bright rising arpeggio
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone({ freq: f, dur: 0.22, type: 'triangle', gain: 0.18, at: i * 0.07 }),
    );
    tone({ freq: 2093, dur: 0.35, type: 'sine', gain: 0.05, at: 0.28 });
    vibrate([25, 40, 25]);
  } else {
    // "Uh-oh" descending wah
    tone({ freq: 440, to: 392, dur: 0.22, type: 'square', gain: 0.09 });
    tone({ freq: 370, to: 277, dur: 0.38, type: 'square', gain: 0.09, at: 0.2 });
    vibrate(70);
  }
}

export function playVictory(won: boolean): void {
  if (muted) return;
  if (won) {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    const times = [0, 0.12, 0.24, 0.36, 0.56, 0.68, 0.82];
    notes.forEach((f, i) => tone({ freq: f, dur: i === notes.length - 1 ? 0.8 : 0.18, type: 'triangle', gain: 0.18, at: times[i] }));
    notes.forEach((f, i) => tone({ freq: f / 2, dur: 0.2, type: 'square', gain: 0.05, at: times[i] }));
    noise({ dur: 1.2, from: 6000, to: 9000, gain: 0.06, at: 0.82, q: 0.5 });
    vibrate([40, 50, 40, 50, 120]);
  } else {
    [392, 349.23, 311.13, 261.63].forEach((f, i) =>
      tone({ freq: f, dur: i === 3 ? 0.9 : 0.28, type: 'triangle', gain: 0.16, at: i * 0.3 }),
    );
    vibrate(150);
  }
}
