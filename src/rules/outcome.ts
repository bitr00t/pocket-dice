export interface Detail {
  label: string;
  value?: string;
}

/** What a roll means under a set of rules. */
export interface Outcome {
  /** Shown largest. */
  total?: string;
  verdict?: string;
  details: Detail[];
  /** Positions of dice that do not count, such as a dropped d20. */
  dimmed?: ReadonlySet<number>;
}

export const signed = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

export const sum = (numbers: readonly number[]): number => numbers.reduce((a, b) => a + b, 0);

/** Position of the first smallest or largest number. */
export const indexOfBest = (numbers: readonly number[], best: 'low' | 'high'): number =>
  numbers.indexOf(best === 'low' ? Math.min(...numbers) : Math.max(...numbers));
