export interface Counter {
  start: number;
  values: number[];
}

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;

export const newCounter = (players: number, start: number): Counter => ({
  start,
  values: Array.from({ length: players }, () => start),
});

export const changeValue = (counter: Counter, player: number, delta: number): Counter => ({
  ...counter,
  values: counter.values.map((value, i) => (i === player ? value + delta : value)),
});

export function parseCounter(data: unknown): Counter | null {
  if (typeof data !== 'object' || data === null) return null;
  const { start, values } = data as Record<string, unknown>;
  if (!Number.isInteger(start) || !Array.isArray(values)) return null;
  if (values.length < MIN_PLAYERS || values.length > MAX_PLAYERS) return null;
  return values.every(Number.isInteger) ? { start: start as number, values } : null;
}
