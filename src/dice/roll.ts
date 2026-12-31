import { KIND_IDS, KINDS, type KindId } from './kinds';
import type { Vec3 } from './math';

export type Pool = Record<KindId, number>;

export const MAX_DICE = 30;
export const EMPTY_POOL: Pool = { d4: 0, d6: 0, d8: 0, d10: 0, 'd10-0': 0, d12: 0, d20: 0 };

/** How a die tumbles in. Purely visual: the value is decided before it moves. */
export interface Throw {
  startedAt: number;
  duration: number;
  axis: Vec3;
  spin: number;
  /** Start offset, relative to the size of the die. */
  from: readonly [number, number];
  twist: number;
}

export interface TableDie {
  key: string;
  kind: KindId;
  /** `null` until the die has been rolled. */
  value: number | null;
  throw: Throw | null;
}

export const MAX_THROW_MS = 1300;

type FillRandom = (buffer: Uint32Array<ArrayBuffer>) => void;
const fillRandom: FillRandom = (buffer) => void crypto.getRandomValues(buffer);

/** Fair integer in [0, n): values that would favor low results are drawn again. */
export function randomInt(n: number, fill: FillRandom = fillRandom): number {
  const buffer = new Uint32Array(1);
  const limit = Math.floor(2 ** 32 / n) * n;
  do fill(buffer);
  while (buffer[0]! >= limit);
  return buffer[0]! % n;
}

export const poolSize = (pool: Pool): number => KIND_IDS.reduce((sum, id) => sum + pool[id], 0);

export function changePool(pool: Pool, id: KindId, delta: 1 | -1): Pool {
  if (delta === 1 && poolSize(pool) >= MAX_DICE) return pool;
  if (delta === -1 && pool[id] === 0) return pool;
  return { ...pool, [id]: pool[id] + delta };
}

/** Turns stored data back into a pool, dropping everything that is not valid. */
export function parsePool(data: unknown): Pool | null {
  if (typeof data !== 'object' || data === null) return null;
  const pool = { ...EMPTY_POOL };
  for (const id of KIND_IDS) {
    const count = (data as Record<string, unknown>)[id];
    if (Number.isInteger(count) && (count as number) > 0) pool[id] = count as number;
  }
  return poolSize(pool) <= MAX_DICE ? pool : null;
}

const diceOf = (pool: Pool): { key: string; kind: KindId }[] =>
  KIND_IDS.flatMap((kind) =>
    Array.from({ length: pool[kind] }, (_, i) => ({ key: `${kind}/${i}`, kind })),
  );

export const layOut = (pool: Pool): TableDie[] =>
  diceOf(pool).map((die) => ({ ...die, value: null, throw: null }));

export function rollPool(pool: Pool, now: number, animate: boolean): TableDie[] {
  return diceOf(pool).map((die) => {
    const { values } = KINDS[die.kind];
    return {
      ...die,
      value: values[randomInt(values.length)]!,
      throw: {
        startedAt: now,
        duration: animate ? 850 + Math.random() * (MAX_THROW_MS - 850) : 0,
        axis: [1, Math.random() * 1.2 - 0.6, Math.random() * 0.6 - 0.3],
        spin: Math.PI * (4 + Math.random() * 2.5),
        from: [Math.random() * 3 - 1.5, 3 + Math.random() * 2],
        twist: Math.random() * 0.36 - 0.18,
      },
    };
  });
}

export interface Subtotal {
  notation: string;
  text: string;
}
export interface Result {
  total: string;
  /** One entry per kind of die, in table order. */
  subtotals: Subtotal[];
}

/** `null` while there is nothing rolled on the table. */
export function summarize(dice: readonly TableDie[]): Result | null {
  if (dice.length === 0 || dice.some((die) => die.value === null)) return null;
  const sum = (list: readonly TableDie[]) => list.reduce((s, die) => s + (die.value ?? 0), 0);
  const subtotals = KIND_IDS.flatMap((id) => {
    const same = dice.filter((die) => die.kind === id);
    return same.length === 0
      ? []
      : [{ notation: notation(id, same.length), text: KINDS[id].label(sum(same)) }];
  });
  const total = subtotals.length === 1 ? subtotals[0]!.text : String(sum(dice));
  return { total, subtotals };
}

export const notation = (id: KindId, count: number): string => (count > 1 ? `${count}${id}` : id);

/** Largest square cell with which `count` dice fit on a table of this size. */
export function cellSize(count: number, width: number, height: number, max: number): number {
  let best = 0;
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    best = Math.max(best, Math.min(width / columns, height / rows));
  }
  return Math.floor(Math.min(best, max));
}
