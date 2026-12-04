// Pure round generation + difficulty logic (no Phaser, so it is unit-testable).
import { COLORS } from './data';

export type Rng = () => number;
export type Level = 1 | 2 | 3;
export type RoundKind =
  | 'findNumber' | 'findLetter' | 'count' | 'add'
  | 'findColor' | 'findShape'
  | 'pattern' | 'patternShape' | 'oddOne'
  | 'compare' | 'nextNumber';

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
  kind: 'pattern' | 'patternShape';
  shown: number[]; // color indices (pattern) or shape indices (patternShape)
  answer: number;
  choices: number[];
  tint: number; // color index used to draw the shapes (patternShape only)
}
export interface FindColorRound {
  kind: 'findColor';
  target: number; // color index
  choices: number[];
}
export interface FindShapeRound {
  kind: 'findShape';
  target: number; // shape index
  choices: number[];
  tint: number; // all shapes in the round share this color
}
export interface OddRound {
  kind: 'oddOne';
  items: { shape: number; color: number }[];
  odd: number; // index of the one that is different
}
export interface AddRound {
  kind: 'add';
  a: number;
  b: number;
  answer: number;
  choices: string[];
}
/** Two groups of fish: pop the group with more (or fewer). */
export interface CompareRound {
  kind: 'compare';
  ask: 'more' | 'fewer';
  counts: [number, number]; // fish in the left and right group (never equal)
  answer: 0 | 1; // which group is right
}
/** A run of numbers with one hidden: 1, 2, ?, 4. */
export interface NextNumberRound {
  kind: 'nextNumber';
  seq: number[]; // the whole run
  gap: number; // index hidden
  answer: number;
  choices: number[];
}
export type Round = CompareRound | NextNumberRound | FindRound | CountRound | PatternRound | AddRound | FindColorRound | FindShapeRound | OddRound;

/** Pacing knobs: a longer dive, but pearls (the big reward) stay at one per PEARL_EVERY puzzles. */
export const PEARL_EVERY = 2;
/** Puzzles per dive that a grown-up can choose (always even, so every pair of puzzles earns a pearl). */
export const DIVE_LENGTHS = [4, 6, 8, 10] as const;
export const DEFAULT_DIVE_LENGTH = 6;
export const cleanDiveLength = (n: unknown): number => (DIVE_LENGTHS as readonly number[]).includes(Number(n)) ? Number(n) : DEFAULT_DIVE_LENGTH;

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

// Pattern pools: indices into COLORS / SHAPES. Shapes avoid look-alikes
// (circle, triangle, star, heart; square and diamond are left out for now).
const COLOR_PATTERN_POOL = [0, 1, 2, 3];
const SHAPE_PATTERN_POOL = [0, 2, 3, 4];

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const levelCfg = {
  1: { numMax: 5, letters: 6, choices: 3, countMax: 3, sumMax: 4, motifs: ['AB'], patLen: 3, patChoices: 2,
    colorsN: 3, shapesN: 3, oddMode: 'color', oddItems: 4, cmpMax: 5, cmpDiff: 2, fewer: 0, seqLen: 3, seqMax: 5 },
  2: { numMax: 10, letters: 13, choices: 4, countMax: 5, sumMax: 5, motifs: ['AB'], patLen: 4, patChoices: 2,
    colorsN: 4, shapesN: 5, oddMode: 'shape', oddItems: 4, cmpMax: 7, cmpDiff: 2, fewer: 0.4, seqLen: 4, seqMax: 10 },
  3: { numMax: 10, letters: 26, choices: 5, countMax: 10, sumMax: 10, motifs: ['AB'], patLen: 5, patChoices: 3,
    colorsN: 6, shapesN: 6, oddMode: 'both', oddItems: 5, cmpMax: 10, cmpDiff: 1, fewer: 0.5, seqLen: 5, seqMax: 10 },
} as const;

/** Skill families: each dive touches numbers, letters, colors/shapes and logic. */
export const FAMILIES: Record<string, RoundKind[]> = {
  math: ['findNumber', 'count', 'add', 'compare', 'nextNumber'],
  letters: ['findLetter'],
  visual: ['findColor', 'findShape'],
  logic: ['pattern', 'patternShape', 'oddOne'],
};
export const ALL_KINDS: RoundKind[] = Object.values(FAMILIES).flat();

/** A dive is built from sets of five (see planFive), cut to `length`, with no puzzle repeated back to back. */
export function planDive(rng: Rng = Math.random, length = 10): RoundKind[] {
  const first = planFive(rng);
  const second = planFive(rng);
  if (first[first.length - 1] === second[0]) [second[0], second[1]] = [second[1], second[0]];
  return [...first, ...second].slice(0, length);
}

/** Five distinct rounds: one from each family, plus one more, in random order. */
function planFive(rng: Rng): RoundKind[] {
  const picks: RoundKind[] = [
    pick(FAMILIES.math, rng),
    'findLetter',
    pick(FAMILIES.visual, rng),
    pick(FAMILIES.logic, rng),
  ];
  const rest = ALL_KINDS.filter((k) => !picks.includes(k));
  picks.push(pick(rest, rng));
  return shuffle(picks, rng);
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
    case 'pattern':
    case 'patternShape': {
      // Kept deliberately easy: a two-item repeat (A B A B ...), very distinct
      // items, and only 2-3 choices. AAB / ABB / ABC motifs are still supported
      // by the generator; add them back to `motifs` in levelCfg when she's ready.
      const motif = pick(cfg.motifs, rng);
      const kinds = Array.from(new Set(motif.split('')));
      const pool = kind === 'patternShape' ? SHAPE_PATTERN_POOL : COLOR_PATTERN_POOL;
      const used = shuffle(pool, rng).slice(0, kinds.length);
      const map: Record<string, number> = {};
      kinds.forEach((k, i) => (map[k] = used[i]));
      const m = motif.length;
      const len = cfg.patLen;
      const full = Array.from({ length: len + 1 }, (_, i) => map[motif[i % m]]);
      const shown = full.slice(0, len);
      const answer = full[len];
      // distractors: the other items from the pattern first, then anything else
      const others = used.filter((c) => c !== answer);
      const rest = shuffle(pool.filter((c) => !used.includes(c)), rng);
      const choices = [answer, ...others, ...rest].slice(0, cfg.patChoices);
      return {
        kind,
        shown,
        answer,
        choices: shuffle(choices, rng),
        tint: kind === 'patternShape' ? randInt(0, 3, rng) : 0,
      };
    }
    case 'findColor': {
      const pool = Array.from({ length: cfg.colorsN }, (_, i) => i);
      const target = pick(pool, rng);
      const others = shuffle(pool.filter((p) => p !== target), rng).slice(0, cfg.choices - 1);
      return { kind, target, choices: shuffle([target, ...others], rng) };
    }
    case 'findShape': {
      const pool = Array.from({ length: cfg.shapesN }, (_, i) => i);
      const target = pick(pool, rng);
      const others = shuffle(pool.filter((p) => p !== target), rng).slice(0, cfg.choices - 1);
      return { kind, target, choices: shuffle([target, ...others], rng), tint: randInt(0, 3, rng) };
    }
    case 'oddOne': {
      const shape = randInt(0, cfg.shapesN - 1, rng);
      const color = randInt(0, cfg.colorsN - 1, rng);
      const mode = cfg.oddMode === 'both' ? pick(['color', 'shape'], rng) : cfg.oddMode;
      let oddShape = shape;
      let oddColor = color;
      if (mode === 'color') {
        oddColor = pick(Array.from({ length: cfg.colorsN }, (_, i) => i).filter((c) => c !== color), rng);
      } else {
        oddShape = pick(Array.from({ length: cfg.shapesN }, (_, i) => i).filter((c) => c !== shape), rng);
      }
      const odd = randInt(0, cfg.oddItems - 1, rng);
      const items = Array.from({ length: cfg.oddItems }, (_, i) =>
        i === odd ? { shape: oddShape, color: oddColor } : { shape, color });
      return { kind, items, odd };
    }
    case 'compare': {
      let a: number, b: number;
      do {
        a = randInt(1, cfg.cmpMax, rng);
        b = randInt(1, cfg.cmpMax, rng);
      } while (Math.abs(a - b) < cfg.cmpDiff);
      const ask = rng() < cfg.fewer ? 'fewer' : 'more';
      const leftWins = ask === 'more' ? a > b : a < b;
      return { kind, ask, counts: [a, b], answer: leftWins ? 0 : 1 };
    }
    case 'nextNumber': {
      // levels 1-2 count up; level 3 sometimes counts down. The gap is the last
      // number at first, then anywhere but the very first.
      const len = cfg.seqLen;
      const down = level === 3 && rng() < 0.4;
      const start = down ? randInt(len, cfg.seqMax, rng) : randInt(1, cfg.seqMax - len + 1, rng);
      const seq = Array.from({ length: len }, (_, i) => (down ? start - i : start + i));
      const gap = level === 1 ? len - 1 : level === 2 ? (rng() < 0.5 ? len - 1 : randInt(1, len - 2, rng)) : randInt(1, len - 1, rng);
      const answer = seq[gap];
      const pool = Array.from({ length: cfg.seqMax }, (_, i) => i + 1).filter((n) => n !== answer);
      const others = shuffle(pool, rng).slice(0, cfg.choices - 1);
      return { kind, seq, gap, answer, choices: shuffle([answer, ...others], rng) };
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

/** A short fingerprint of a round, to avoid showing the same puzzle again and again. */
export function roundSig(r: Round): string {
  switch (r.kind) {
    case 'findNumber': case 'findLetter': return `${r.kind}:${r.target}`;
    case 'count': return `count:${r.target}`;
    case 'add': return `add:${Math.min(r.a, r.b)}+${Math.max(r.a, r.b)}`;
    case 'compare': return `compare:${r.ask}:${Math.min(...r.counts)}-${Math.max(...r.counts)}`;
    case 'nextNumber': return `next:${r.seq.join(',')}:${r.gap}`;
    case 'findColor': case 'findShape': return `${r.kind}:${r.target}`;
    case 'pattern': case 'patternShape': return `${r.kind}:${r.shown.join('')}:${r.answer}`;
    case 'oddOne': return `odd:${r.items[0].shape}${r.items[0].color}:${r.items[r.odd].shape}${r.items[r.odd].color}`;
  }
}

/** Like makeRound, but re-draws (a few times) if it is one of the last two puzzles of this kind she saw. */
export function makeFreshRound(kind: RoundKind, level: Level, recent: readonly string[], rng: Rng = Math.random): Round {
  const sameKind = recent.filter((s) => s.startsWith(`${kindTag(kind)}:`)).slice(-2);
  let r = makeRound(kind, level, rng);
  for (let i = 0; i < 20 && sameKind.includes(roundSig(r)); i++) r = makeRound(kind, level, rng);
  return r;
}
const kindTag = (k: RoundKind): string => (k === 'nextNumber' ? 'next' : k === 'oddOne' ? 'odd' : k);

/**
 * Respond within a dive: after the first half, a flawless run nudges the second half up a level,
 * and a rough run (about a miss per puzzle or worse) eases it down. Not saved; the whole dive still
 * feeds adaptLevel.
 */
export function midDiveShift(firstHalfMisses: number[]): -1 | 0 | 1 {
  const total = firstHalfMisses.reduce((a, b) => a + b, 0);
  return total === 0 ? 1 : total >= Math.max(3, firstHalfMisses.length) ? -1 : 0;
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
    // a near-flawless dive counts double, so a kid who is clearly ready moves up after one
    streak += avg <= 0.2 ? 2 : 1;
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

/** Parents can nudge how hard the puzzles are, per save, without stopping the gentle auto-adjusting. */
export type Difficulty = 'easier' | 'auto' | 'harder';
export const DIFFICULTIES: Difficulty[] = ['easier', 'auto', 'harder'];
export function shiftLevel(level: Level, by: number): Level {
  return Math.max(1, Math.min(3, level + by)) as Level;
}
export function effectiveLevel(level: Level, d: Difficulty): Level {
  return shiftLevel(level, d === 'easier' ? -1 : d === 'harder' ? 1 : 0);
}

export const colorCount = COLORS.length;
