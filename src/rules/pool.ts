import { KIND_IDS, KINDS, type KindId } from '../dice/kinds';
import type { RolledDie } from '../dice/roll';
import { signed, sum, type Outcome } from './outcome';

export type Pool = Record<KindId, number>;

export const MAX_DICE = 30;
export const EMPTY_POOL: Pool = { d4: 0, d6: 0, d8: 0, d10: 0, 'd10-0': 0, d12: 0, d20: 0 };

export const poolSize = (pool: Pool): number => sum(KIND_IDS.map((id) => pool[id]));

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

export const diceOf = (pool: Pool): KindId[] =>
  KIND_IDS.flatMap((id) => Array.from({ length: pool[id] }, () => id));

export const notation = (id: KindId, count: number): string => (count > 1 ? `${count}${id}` : id);

export function evaluatePool(dice: readonly RolledDie[], bonus: number): Outcome {
  const subtotals = KIND_IDS.flatMap((id) => {
    const same = dice.filter((die) => die.kind === id).map((die) => die.value);
    return same.length === 0
      ? []
      : [{ label: notation(id, same.length), value: KINDS[id].label(sum(same)) }];
  });
  if (subtotals.length === 1 && bonus === 0) return { total: subtotals[0]!.value, details: [] };
  return {
    total: String(sum(dice.map((die) => die.value)) + bonus),
    details: bonus === 0 ? subtotals : [...subtotals, { label: 'Bonus', value: signed(bonus) }],
  };
}
