// Pure round generation + difficulty logic (no Phaser, so it is unit-testable).
import { COLORS } from './data';

export type Rng = () => number;
export type Level = 1 | 2 | 3;
export type RoundKind = 'findNumber' | 'findLetter' | 'count' | 'pattern' | 'add';

export interface FindRound {
  kind: 'findNumber' | 'findLetter';
  target: string;
  choices: string[];
}
export interface CountRound {
  kind: 'count';
  target: number;
  bubbles: number;
}
export interface PatternRound {
  kind: 'pattern';
  shown: number[]; // color indices
  answer: number;
  choices: number[];
}
export interface AddRound {
  kind: 'add';
  a: number;
  b: number;
  answer: number;
  choices: string[];
}
export type Round = FindRound | CountRound | PatternRound | AddRound;

export const ROUNDS_PER_DIVE = 5;

const pick = <T>(arr: readonly T[], rng: Rng): T => arr[Math.floor(rng() * arr.length)];
const randInt = (lo: number, hi: number, rng: Rng) => lo + Math.floor(rng() * (hi - lo + 1));

export function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const levelCfg = {
  1: { numMax: 5, letters: 6, choices: 3, countMax: 3, sumMax: 3, motifs: ['AB'] },
  2: { numMax: 10, letters: 13, choices: 4, countMax: 5, sumMax: 5, motifs: ['AB', 'AAB', 'ABB'] },
  3: { numMax: 10, letters: 26, choices: 5, countMax: 10, sumMax: 10, motifs: ['AB', 'AAB', 'ABB', 'ABC'] },
} as const;

/** One of each kind per dive, in random order. */
export function planDive(rng: Rng = Math.random): RoundKind[] {
  return shuffle<RoundKind>(['findNumber', 'findLetter', 'count', 'pattern', 'add'], rng);
}

export function makeRound(kind: RoundKind, level: Level, rng: Rng = Math.random): Round {
  const cfg = levelCfg[level];
  switch (kind) {
    case 'findNumber': {
      const pool = Array.from({ length: cfg.numMax }, (_, i) => String(i + 1));
      const target = pick(pool, rng);
      const others = shuffle(pool.filter((p) => p !== target), rng).slice(0, cfg.choices - 1);
      return { kind, target, choices: shuffle([target, ...others], rng) };
    }
    case 'findLetter': {
      const pool = LETTERS.slice(0, cfg.letters).split('');
      const target = pick(pool, rng);
      const others = shuffle(pool.filter((p) => p !== target), rng).slice(0, cfg.choices - 1);
      return { kind, target, choices: shuffle([target, ...others], rng) };
    }
    case 'count': {
      const target = randInt(1, cfg.countMax, rng);
      return { kind, target, bubbles: Math.min(target + 3, 13) };
    }
    case 'pattern': {
      const motif = pick(cfg.motifs, rng);
      const kinds = Array.from(new Set(motif.split('')));
      const colors = shuffle([0, 1, 2, 3], rng).slice(0, kinds.length);
      const map: Record<string, number> = {};
      kinds.forEach((k, i) => (map[k] = colors[i]));
      const m = motif.length;
      const extra = randInt(0, m - 1, rng);
      const len = m * 2 - 1 + extra;
      const full = Array.from({ length: len + 1 }, (_, i) => map[motif[i % m]]);
      const shown = full.slice(0, len);
      const answer = full[len];
      const distract = shuffle([0, 1, 2, 3].filter((c) => c !== answer), rng).slice(0, 2);
      return { kind, shown, answer, choices: shuffle([answer, ...distract], rng) };
    }
    case 'add': {
      let a: number, b: number;
      do {
        a = randInt(1, cfg.sumMax - 1, rng);
        b = randInt(1, cfg.sumMax - 1, rng);
      } while (a + b > cfg.sumMax);
      const answer = a + b;
      const pool: number[] = [];
      for (let n = 1; n <= Math.max(cfg.sumMax, 3) + 1; n++) if (n !== answer) pool.push(n);
      const others = shuffle(pool, rng).slice(0, cfg.choices - 1);
      return {
        kind,
        a,
        b,
        answer,
        choices: shuffle([String(answer), ...others.map(String)], rng),
      };
    }
  }
}

export interface Progress {
  level: Level;
  streak: number; // clean dives in a row
  struggle: number; // rough dives in a row
}

/** Gentle auto-difficulty: move up after clean dives, down after repeated rough ones. */
export function adaptLevel(p: Progress, missesPerRound: number[]): Progress {
  const total = missesPerRound.reduce((a, b) => a + b, 0);
  const avg = total / Math.max(1, missesPerRound.length);
  let { level, streak, struggle } = p;
  if (avg <= 0.6) {
    streak++;
    struggle = 0;
  } else if (avg >= 2) {
    struggle++;
    streak = 0;
  } else {
    streak = Math.max(0, streak - 1);
    struggle = 0;
  }
  if (streak >= 2 && level < 3) {
    level = (level + 1) as Level;
    streak = 0;
  }
  if (struggle >= 2 && level > 1) {
    level = (level - 1) as Level;
    struggle = 0;
  }
  return { level, streak, struggle };
}

export const colorCount = COLORS.length;
