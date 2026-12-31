import { describe, expect, it } from 'vitest';
import { KINDS, type DieId } from './kinds';
import { cellSize, layOut, randomInt, rollMany, throwOntoTable } from './roll';

describe('randomInt', () => {
  it('draws again instead of favoring low numbers', () => {
    const draws = [2 ** 32 - 1, 7];
    expect(randomInt(20, (buffer) => void (buffer[0] = draws.shift()!))).toBe(7);
    expect(draws).toHaveLength(0);
  });

  it.each(Object.keys(KINDS) as DieId[])('rolls every value of a %s about equally often', (id) => {
    const { values } = KINDS[id];
    const perValue = 2000;
    const counts = new Map<number, number>();
    for (const { value } of rollMany(id, perValue * values.length)) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    expect(counts.size).toBe(values.length);
    // 2000 expected per value with a deviation of about 45, so this allows 7 sigma.
    for (const count of counts.values()) expect(Math.abs(count - perValue)).toBeLessThan(315);
  });
});

it('keeps each die in its place from waiting to rolled', () => {
  const waiting = layOut(['d6', 'd6', 'd20']);
  const rolled = throwOntoTable([...rollMany('d6', 2), ...rollMany('d20', 1)], 0, true);
  expect(rolled.map((die) => die.key)).toEqual(waiting.map((die) => die.key));
  expect(new Set(rolled.map((die) => die.key)).size).toBe(3);
});

it('sizes dice so that all of them fit on the table', () => {
  for (let count = 1; count <= 80; count++) {
    const size = cellSize(count, 395, 380, 260);
    expect(Math.floor(395 / size) * Math.floor(380 / size)).toBeGreaterThanOrEqual(count);
  }
});
