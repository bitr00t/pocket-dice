import { KINDS, type DieId } from './kinds';
import type { Vec3 } from './math';

export interface RolledDie {
  kind: DieId;
  value: number;
}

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
  kind: DieId;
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

export type RollDie = (kind: DieId) => RolledDie;

export const rollDie: RollDie = (kind) => {
  const { values } = KINDS[kind];
  return { kind, value: values[randomInt(values.length)]! };
};

export const rollMany = (kind: DieId, count: number, roll: RollDie = rollDie): RolledDie[] =>
  Array.from({ length: count }, () => roll(kind));

const keyOf = (kind: DieId, index: number) => `${kind}/${index}`;

/** Dice that wait for their roll. */
export const layOut = (kinds: readonly DieId[]): TableDie[] =>
  kinds.map((kind, i) => ({ key: keyOf(kind, i), kind, value: null, throw: null }));

export const throwOntoTable = (
  dice: readonly RolledDie[],
  now: number,
  animate: boolean,
): TableDie[] =>
  dice.map(({ kind, value }, i) => ({
    key: keyOf(kind, i),
    kind,
    value,
    throw: {
      startedAt: now,
      duration: animate ? 850 + Math.random() * (MAX_THROW_MS - 850) : 0,
      axis: [1, Math.random() * 1.2 - 0.6, Math.random() * 0.6 - 0.3],
      spin: Math.PI * (4 + Math.random() * 2.5),
      from: [Math.random() * 3 - 1.5, 3 + Math.random() * 2],
      twist: Math.random() * 0.36 - 0.18,
    },
  }));

/** Largest square cell with which `count` dice fit on a table of this size. */
export function cellSize(count: number, width: number, height: number, max: number): number {
  let best = 0;
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    best = Math.max(best, Math.min(width / columns, height / rows));
  }
  return Math.floor(Math.min(best, max));
}
