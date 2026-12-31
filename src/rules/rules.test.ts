import { describe, expect, it } from 'vitest';
import { HEADS, TAILS, type DieId } from '../dice/kinds';
import type { RollDie, RolledDie } from '../dice/roll';
import { evaluateCoins, evaluateMagic, flipMagic, MAX_COINS, type MagicFlips } from './coins';
import { changeValue, newCounter, parseCounter } from './counter';
import { cthulhuDice, evaluateCthulhu, successLevel } from './cthulhu';
import { evaluateDnd } from './dnd';
import { evaluateDsa, qualityLevel } from './dsa';
import { changePool, EMPTY_POOL, evaluatePool, MAX_DICE, parsePool } from './pool';
import { evaluateShadowrun, rollShadowrun } from './shadowrun';

const dice = (kind: DieId, ...values: number[]): RolledDie[] =>
  values.map((value) => ({ kind, value }));
/** Rolls the given values one after another. */
const loaded = (...values: number[]): RollDie => (kind) => ({ kind, value: values.shift()! });
const values = (rolled: RolledDie[]) => rolled.map((die) => die.value);

describe('dice pool', () => {
  it('adds and removes dice within its limits', () => {
    const one = changePool(EMPTY_POOL, 'd6', 1);
    expect(one.d6).toBe(1);
    expect(changePool(one, 'd6', -1)).toEqual(EMPTY_POOL);
    expect(changePool(EMPTY_POOL, 'd6', -1)).toBe(EMPTY_POOL);
    const full = { ...EMPTY_POOL, d6: MAX_DICE };
    expect(changePool(full, 'd4', 1)).toBe(full);
  });

  it('ignores broken stored data', () => {
    expect(parsePool(null)).toBeNull();
    expect(parsePool({ d6: 2, d20: -1, d8: 'x', d7: 3 })).toEqual({ ...EMPTY_POOL, d6: 2 });
    expect(parsePool({ d6: 1e9 })).toBeNull();
  });

  it('adds everything up, bonus included, and splits it by kind', () => {
    expect(evaluatePool([...dice('d6', 3, 4), ...dice('d20', 14)], 0)).toEqual({
      total: '21',
      details: [
        { label: '2d6', value: '7' },
        { label: 'd20', value: '14' },
      ],
    });
    expect(evaluatePool(dice('d6', 3), -1)).toEqual({
      total: '2',
      details: [
        { label: 'd6', value: '3' },
        { label: 'Bonus', value: '−1' },
      ],
    });
  });

  it('reads d10-0 and d10 together as 1 to 100', () => {
    expect(evaluatePool([...dice('d10', 1), ...dice('d10-0', 0)], 0).total).toBe('1');
    expect(evaluatePool([...dice('d10', 10), ...dice('d10-0', 90)], 0).total).toBe('100');
  });

  it('shows a single d10-0 as printed on the die', () => {
    expect(evaluatePool(dice('d10-0', 0), 0).total).toBe('00');
  });
});

describe('D&D', () => {
  it('keeps the right die and adds the modifier', () => {
    const rolled = dice('d20', 8, 15);
    expect(evaluateDnd(rolled, 'advantage', 3)).toMatchObject({ total: '18', dimmed: new Set([0]) });
    expect(evaluateDnd(rolled, 'disadvantage', 3)).toMatchObject({
      total: '11',
      dimmed: new Set([1]),
    });
    expect(evaluateDnd(dice('d20', 9), 'normal', -2).total).toBe('7');
  });

  it('drops exactly one die if both are equal', () => {
    expect(evaluateDnd(dice('d20', 9, 9), 'advantage', 0).dimmed).toEqual(new Set([1]));
  });

  it('names a natural 20 and 1 only if the die counts', () => {
    expect(evaluateDnd(dice('d20', 20, 1), 'advantage', 0).verdict).toBe('Natural 20');
    expect(evaluateDnd(dice('d20', 20, 1), 'disadvantage', 5).verdict).toBe('Natural 1');
    expect(evaluateDnd(dice('d20', 15), 'normal', 5).verdict).toBeUndefined();
  });

  it('drops the lowest of four for an ability score, without the modifier', () => {
    expect(evaluateDnd(dice('d6', 4, 1, 6, 1), 'ability', 5)).toMatchObject({
      total: '11',
      dimmed: new Set([1]),
    });
  });
});

describe('Shadowrun', () => {
  it('counts fives and sixes as hits', () => {
    expect(evaluateShadowrun(dice('d6', 5, 6, 4, 1), 4)).toMatchObject({
      total: '2',
      verdict: 'hits',
      dimmed: new Set([2, 3]),
    });
  });

  it('calls a glitch on more than half ones, not on exactly half', () => {
    expect(evaluateShadowrun(dice('d6', 1, 1, 5, 3), 4).verdict).toBe('hit');
    expect(evaluateShadowrun(dice('d6', 1, 1, 1, 5), 4).verdict).toBe('hit, but a glitch');
    expect(evaluateShadowrun(dice('d6', 1, 1, 1, 4), 4).verdict).toBe('Critical glitch');
  });

  it('adds a die for each six only with the Rule of Six', () => {
    expect(values(rollShadowrun(2, true, loaded(6, 6, 2, 3)))).toEqual([6, 6, 2, 3]);
    expect(values(rollShadowrun(2, false, loaded(6, 6, 2)))).toEqual([6, 6]);
  });
});

describe('DSA', () => {
  const check = { attributes: [12, 13, 14], skill: 7, modifier: 0 } as const;
  const verdict = (rolled: number[], changes = {}) =>
    evaluateDsa(dice('d20', ...rolled), { ...check, ...changes });

  it('pays for dice above the attribute with skill points', () => {
    expect(verdict([14, 13, 17])).toEqual({
      verdict: 'Passed',
      details: [
        { label: 'Quality level', value: '1' },
        { label: 'Skill points left', value: '2' },
      ],
    });
    expect(verdict([18, 15, 14])).toEqual({
      verdict: 'Failed',
      details: [{ label: 'Skill points missing', value: '1' }],
    });
  });

  it('applies the modifier to all three attributes', () => {
    expect(verdict([12, 13, 14], { modifier: -2 }).details[1]?.value).toBe('1');
    expect(verdict([14, 15, 16], { modifier: 2 }).details[1]?.value).toBe('7');
    expect(verdict([1, 1, 1], { modifier: -12 }).verdict).toBe('Failed');
  });

  it('knows critical successes and botches', () => {
    expect(verdict([1, 20, 1]).verdict).toBe('Critical success');
    expect(verdict([20, 1, 20]).verdict).toBe('Botch');
  });

  it('turns points into quality levels', () => {
    expect([0, 3, 4, 6, 7, 9, 10, 12, 13, 15, 16, 25].map(qualityLevel)).toEqual([
      1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6,
    ]);
  });
});

describe('Call of Cthulhu', () => {
  const roll = (extra: number, tens: number[], units: number, skill = 50) =>
    evaluateCthulhu([...dice('d10-0', ...tens), ...dice('units', units)], skill, extra);

  it('reads 00 and 0 as 100', () => {
    expect(roll(0, [0], 0).total).toBe('100');
    expect(roll(0, [0], 7).total).toBe('7');
    expect(roll(0, [30], 0).total).toBe('30');
  });

  it('picks the best or worst tens die together with the ones', () => {
    expect(roll(1, [40, 20], 5)).toMatchObject({ total: '25', dimmed: new Set([0]) });
    expect(roll(-1, [40, 20], 5)).toMatchObject({ total: '45', dimmed: new Set([1]) });
    // The 00 is the worst die here, because it reads as 100.
    expect(roll(1, [0, 90], 0).total).toBe('90');
    expect(roll(-1, [0, 90], 0).total).toBe('100');
  });

  it('grades the success', () => {
    const levels = [1, 10, 11, 25, 26, 50, 51, 99, 100].map((n) => successLevel(n, 50));
    expect(levels).toEqual([
      'Critical success',
      'Extreme success',
      'Hard success',
      'Hard success',
      'Regular success',
      'Regular success',
      'Failure',
      'Failure',
      'Fumble',
    ]);
    expect(successLevel(96, 49)).toBe('Fumble');
    expect(successLevel(96, 50)).toBe('Failure');
  });

  it('uses one more tens die for each bonus or penalty', () => {
    expect(cthulhuDice(0)).toEqual(['d10-0', 'units']);
    expect(cthulhuDice(-2)).toEqual(['d10-0', 'd10-0', 'd10-0', 'units']);
  });
});

describe('coins', () => {
  const flips: MagicFlips = { count: 1, untilLoss: false, call: 'heads', thumb: 'off' };
  const [H, T] = [HEADS, TAILS];

  it('names one coin and counts several', () => {
    expect(evaluateCoins(dice('coin', T))).toEqual({ verdict: 'Tails', details: [] });
    expect(evaluateCoins(dice('coin', T, H, H))).toMatchObject({ total: '2', verdict: 'heads' });
  });

  it('wins if the called side comes up', () => {
    expect(evaluateMagic(dice('coin', H), flips).verdict).toBe('Won');
    expect(evaluateMagic(dice('coin', H), { ...flips, call: 'tails' }).verdict).toBe('Lost');
  });

  it('ignores one coin of each pair with Krark’s Thumb, never two of the same pair', () => {
    const pairs = dice('coin', T, H, T, T, H, H);
    const wins = evaluateMagic(pairs, { ...flips, count: 3, thumb: 'wins' });
    expect(wins).toMatchObject({ total: '2', dimmed: new Set([0, 3, 5]) });
    const losses = evaluateMagic(pairs, { ...flips, count: 3, thumb: 'losses' });
    expect(losses).toMatchObject({ total: '1', dimmed: new Set([1, 3, 5]) });
  });

  it('flips two coins for each flip with the Thumb', () => {
    expect(flipMagic({ ...flips, count: 3, thumb: 'wins' })).toHaveLength(6);
  });

  it('keeps flipping until the first loss', () => {
    const until = { ...flips, untilLoss: true };
    const coins = flipMagic(until, loaded(H, H, T, H));
    expect(values(coins)).toEqual([H, H, T]);
    expect(evaluateMagic(coins, until)).toMatchObject({ total: '2', verdict: 'won before the loss' });
    const lucky = flipMagic(until, (kind) => ({ kind, value: H }));
    expect(lucky).toHaveLength(MAX_COINS);
    expect(evaluateMagic(lucky, until).verdict).toBe('won, no loss yet');
  });
});

describe('counter', () => {
  it('changes one player only', () => {
    expect(changeValue(newCounter(3, 20), 1, -5).values).toEqual([20, 15, 20]);
  });

  it('ignores broken stored data', () => {
    expect(parseCounter({ start: 20, values: [20, -3] })).toEqual({ start: 20, values: [20, -3] });
    expect(parseCounter({ start: 20, values: [20] })).toBeNull();
    expect(parseCounter({ start: 20, values: [20, 'x'] })).toBeNull();
    expect(parseCounter('x')).toBeNull();
  });
});
