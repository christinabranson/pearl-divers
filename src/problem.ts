// Math problems for the grown-ups gate (pure, so it can be tested).
export interface Problem {
  text: string;
  answer: number;
}

/** A fresh two-digit problem: add, subtract (never negative) or multiply by a single digit. */
export function makeProblem(rand: () => number = Math.random): Problem {
  const r = (lo: number, hi: number): number => lo + Math.floor(rand() * (hi - lo + 1));
  switch (r(0, 2)) {
    case 0: {
      const a = r(23, 89);
      const b = r(23, 89);
      return { text: `${a} + ${b} = ?`, answer: a + b };
    }
    case 1: {
      const a = r(52, 99);
      const b = r(18, a - 15);
      return { text: `${a} - ${b} = ?`, answer: a - b };
    }
    default: {
      const a = r(12, 19);
      const b = r(4, 9);
      return { text: `${a} X ${b} = ?`, answer: a * b };
    }
  }
}
