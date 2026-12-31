import { describe, expect, it } from 'vitest';
import { KIND_IDS, KINDS, type KindId } from './kinds';
import {
  cellSize,
  changePool,
  EMPTY_POOL,
  layOut,
  MAX_DICE,
  parsePool,
  rollPool,
  randomInt,
  summarize,
  type TableDie,
} from './roll';

const rolled = (kind: KindId, value: number): TableDie => ({
  key: `${kind}/${value}`,
  kind,
  value,
  throw: null,
});

describe('randomInt', () => {
  it('draws again instead of favoring low numbers', () => {
    const draws = [2 ** 32 - 1, 7];
    expect(randomInt(20, (buffer) => void (buffer[0] = draws.shift()!))).toBe(7);
    expect(draws).toHaveLength(0);
  });

  it.each(KIND_IDS)('rolls every value of a %s about equally often', (id) => {
    const { values } = KINDS[id];
    const perValue = 2000;
    const counts = new Map<number, number>();
    for (let i = 0; i < perValue * values.length; i++) {
      const value = values[randomInt(values.length)]!;
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    expect(counts.size).toBe(values.length);
    // 2000 expected per value with a deviation of about 45, so this allows 7 sigma.
    for (const count of counts.values()) expect(Math.abs(count - perValue)).toBeLessThan(315);
  });
});

describe('pool', () => {
  it('adds and removes dice within its limits', () => {
    const one = changePool(EMPTY_POOL, 'd6', 1);
    expect(one.d6).toBe(1);
    expect(changePool(one, 'd6', -1)).toEqual(EMPTY_POOL);
    expect(changePool(EMPTY_POOL, 'd6', -1)).toBe(EMPTY_POOL);
    const full = { ...EMPTY_POOL, d6: MAX_DICE };
    expect(changePool(full, 'd4', 1)).toBe(full);
  });

  it('rolls exactly the chosen dice', () => {
    const dice = rollPool({ ...EMPTY_POOL, d6: 2, d20: 1 }, 0, true);
    expect(dice.map((die) => die.kind)).toEqual(['d6', 'd6', 'd20']);
    for (const die of dice) expect(KINDS[die.kind].values).toContain(die.value);
  });

  it('ignores broken stored data', () => {
    expect(parsePool(null)).toBeNull();
    expect(parsePool({ d6: 2, d20: -1, d8: 'x', d7: 3 })).toEqual({ ...EMPTY_POOL, d6: 2 });
    expect(parsePool({ d6: 1e9 })).toBeNull();
  });
});

describe('summarize', () => {
  it('has no result before the roll', () => {
    expect(summarize([])).toBeNull();
    expect(summarize(layOut({ ...EMPTY_POOL, d6: 1 }))).toBeNull();
  });

  it('adds everything up and splits it by kind', () => {
    expect(summarize([rolled('d6', 3), rolled('d6', 4), rolled('d20', 14)])).toEqual({
      total: '21',
      subtotals: [
        { notation: '2d6', text: '7' },
        { notation: 'd20', text: '14' },
      ],
    });
  });

  it('reads d10-0 and d10 together as 1 to 100', () => {
    expect(summarize([rolled('d10', 1), rolled('d10-0', 0)])?.total).toBe('1');
    expect(summarize([rolled('d10', 10), rolled('d10-0', 90)])?.total).toBe('100');
  });

  it('shows a single d10-0 as printed on the die', () => {
    expect(summarize([rolled('d10-0', 0)])?.total).toBe('00');
  });
});

it('sizes dice so that all of them fit on the table', () => {
  for (let count = 1; count <= MAX_DICE; count++) {
    const size = cellSize(count, 395, 380, 260);
    expect(Math.floor(395 / size) * Math.floor(380 / size)).toBeGreaterThanOrEqual(count);
  }
});
