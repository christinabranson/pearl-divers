import { describe, it, expect } from 'vitest';
import { makeRound, planDive, adaptLevel, type Level, type RoundKind } from '../src/rounds';

// seeded rng so failures are reproducible
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
const levels: Level[] = [1, 2, 3];
const kinds: RoundKind[] = ['findNumber', 'findLetter', 'count', 'pattern', 'add'];

describe('round generation', () => {
  it('plans one of each kind per dive', () => {
    for (let s = 0; s < 50; s++) {
      expect([...planDive(rng(s))].sort()).toEqual([...kinds].sort());
    }
  });

  it('find rounds: target is among distinct choices, in range', () => {
    for (const level of levels) for (let s = 0; s < 300; s++) {
      const n = makeRound('findNumber', level, rng(s));
      if (n.kind !== 'findNumber') throw new Error('kind');
      expect(n.choices).toContain(n.target);
      expect(new Set(n.choices).size).toBe(n.choices.length);
      const max = level === 1 ? 5 : 10;
      n.choices.forEach((c) => { expect(+c).toBeGreaterThanOrEqual(1); expect(+c).toBeLessThanOrEqual(max); });
      const l = makeRound('findLetter', level, rng(s + 999));
      if (l.kind !== 'findLetter') throw new Error('kind');
      expect(l.choices).toContain(l.target);
      expect(new Set(l.choices).size).toBe(l.choices.length);
      expect(l.choices.length).toBe(level === 1 ? 3 : level === 2 ? 4 : 5);
    }
  });

  it('count rounds: enough bubbles to pop, within level range', () => {
    for (const level of levels) for (let s = 0; s < 300; s++) {
      const r = makeRound('count', level, rng(s));
      if (r.kind !== 'count') throw new Error('kind');
      const max = level === 1 ? 3 : level === 2 ? 5 : 10;
      expect(r.target).toBeGreaterThanOrEqual(1);
      expect(r.target).toBeLessThanOrEqual(max);
      expect(r.bubbles).toBeGreaterThan(r.target - 1);
      expect(r.bubbles).toBeLessThanOrEqual(13);
    }
  });

  it('add rounds: answer is a+b, within level sum, choices unique and contain answer', () => {
    for (const level of levels) for (let s = 0; s < 500; s++) {
      const r = makeRound('add', level, rng(s));
      if (r.kind !== 'add') throw new Error('kind');
      const maxSum = level === 1 ? 3 : level === 2 ? 5 : 10;
      expect(r.a).toBeGreaterThanOrEqual(1);
      expect(r.b).toBeGreaterThanOrEqual(1);
      expect(r.answer).toBe(r.a + r.b);
      expect(r.answer).toBeLessThanOrEqual(maxSum);
      expect(r.choices).toContain(String(r.answer));
      expect(new Set(r.choices).size).toBe(r.choices.length);
    }
  });

  it('pattern rounds: answer continues the motif, exactly one correct choice, shown fits the card', () => {
    for (const level of levels) for (let s = 0; s < 500; s++) {
      const r = makeRound('pattern', level, rng(s));
      if (r.kind !== 'pattern') throw new Error('kind');
      expect(r.shown.length).toBeLessThanOrEqual(7);
      expect(r.choices).toContain(r.answer);
      expect(new Set(r.choices).size).toBe(r.choices.length);
      // some motif of length 2 or 3 must explain shown+answer
      const full = [...r.shown, r.answer];
      const fits = [2, 3].some((m) => full.every((c, i) => c === full[i % m]) &&
        new Set(full.slice(0, m)).size > 1);
      expect(fits).toBe(true);
    }
  });
});

describe('adaptive difficulty', () => {
  const p = { level: 1 as Level, streak: 0, struggle: 0 };
  it('moves up after two clean dives', () => {
    let s = adaptLevel(p, [0, 0, 0, 0, 0]);
    expect(s.level).toBe(1);
    s = adaptLevel(s, [0, 0, 1, 0, 0]);
    expect(s.level).toBe(2);
  });
  it('never exceeds level 3 or drops below 1', () => {
    let s = { level: 3 as Level, streak: 5, struggle: 0 };
    s = adaptLevel(s, [0, 0, 0, 0, 0]);
    expect(s.level).toBe(3);
    let t = { level: 1 as Level, streak: 0, struggle: 5 };
    t = adaptLevel(t, [4, 4, 4, 4, 4]);
    expect(t.level).toBe(1);
  });
  it('drops a level after two rough dives', () => {
    let s = { level: 2 as Level, streak: 0, struggle: 0 };
    s = adaptLevel(s, [3, 3, 3, 3, 3]);
    expect(s.level).toBe(2);
    s = adaptLevel(s, [3, 3, 3, 3, 3]);
    expect(s.level).toBe(1);
  });
});
