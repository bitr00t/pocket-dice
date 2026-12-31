import type { RolledDie } from '../dice/roll';
import { sum, type Outcome } from './outcome';

export interface DsaCheck {
  attributes: readonly [number, number, number];
  skill: number;
  /** Raises or lowers all three attributes, as in the 5th edition. */
  modifier: number;
}

export const qualityLevel = (pointsLeft: number): number =>
  Math.min(6, Math.max(1, Math.ceil(pointsLeft / 3)));

export function evaluateDsa(dice: readonly RolledDie[], check: DsaCheck): Outcome {
  const values = dice.map((die) => die.value);
  const targets = check.attributes.map((attribute) => attribute + check.modifier);
  if (targets.some((target) => target < 1)) {
    return { verdict: 'Failed', details: [{ label: 'The penalty takes an attribute below 1' }] };
  }

  const success = (verdict: string, left: number): Outcome => ({
    verdict,
    details: [
      { label: 'Quality level', value: String(qualityLevel(left)) },
      { label: 'Skill points left', value: String(left) },
    ],
  });
  if (values.filter((value) => value === 1).length >= 2) {
    return success('Critical success', check.skill);
  }
  if (values.filter((value) => value === 20).length >= 2) return { verdict: 'Botch', details: [] };

  const needed = sum(values.map((value, i) => Math.max(0, value - targets[i]!)));
  const left = check.skill - needed;
  if (left >= 0) return success('Passed', left);
  return { verdict: 'Failed', details: [{ label: 'Skill points missing', value: String(-left) }] };
}
