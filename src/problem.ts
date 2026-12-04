// Math problems for the grown-ups gate (pure, so it can be tested).
export interface Problem {
  text: string;
  answer: number;
}

/** A fresh easy-for-a-grown-up problem (answer 10+, so a guess or a toddler rarely lands it): add, subtract or times-table. */
export function makeProblem(rand: () => number = Math.random): Problem {
  const r = (lo: number, hi: number): number => lo + Math.floor(rand() * (hi - lo + 1));
  switch (r(0, 2)) {
    case 0: {
      const a = r(7, 19);
      const b = r(3, 9);
      return { text: `${a} + ${b} = ?`, answer: a + b };
    }
    case 1: {
      const a = r(19, 29);
      const b = r(3, 9);
      return { text: `${a} - ${b} = ?`, answer: a - b };
    }
    default: {
      const a = r(3, 9);
      const b = r(4, 9);
      return { text: `${a} X ${b} = ?`, answer: a * b };
    }
  }
}
