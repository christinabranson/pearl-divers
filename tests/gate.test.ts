import { describe, it, expect } from 'vitest';
import { makeProblem } from '../src/problem';

function rng(seed: number) {
  // mulberry32
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('grown-ups gate', () => {
  it('always makes a solvable, easy problem with an answer of 10 or more', () => {
    const kinds = new Set<string>();
    for (let s = 0; s < 500; s++) {
      const p = makeProblem(rng(s));
      const m = /^(\d+) ([+\-X]) (\d+) = \?$/.exec(p.text);
      expect(m, p.text).not.toBeNull();
      const [a, op, b] = [Number(m![1]), m![2], Number(m![3])];
      kinds.add(op);
      expect(op === '+' ? a + b : op === '-' ? a - b : a * b).toBe(p.answer);
      expect(p.answer).toBeGreaterThan(9);
      expect(p.answer).toBeLessThan(100);
      expect(Math.max(a, b)).toBeLessThan(30);
      expect(p.answer).toBeLessThan(10000);
    }
    expect(kinds.size).toBe(3);
  });
});
