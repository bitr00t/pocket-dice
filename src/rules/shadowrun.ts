import { rollDie, type RollDie, type RolledDie } from '../dice/roll';
import type { Outcome } from './outcome';

export const MAX_POOL = 40;

/** With the Rule of Six every six counts and brings another die. */
export function rollShadowrun(
  pool: number,
  ruleOfSix: boolean,
  roll: RollDie = rollDie,
): RolledDie[] {
  const dice: RolledDie[] = [];
  let open = pool;
  while (open > 0) {
    const die = roll('d6');
    dice.push(die);
    if (!ruleOfSix || die.value !== 6) open--;
  }
  return dice;
}

/** Hits are 5 and 6. More than half ones is a glitch, as in the 5th and 6th edition. */
export function evaluateShadowrun(dice: readonly RolledDie[], pool: number): Outcome {
  const hits = dice.filter((die) => die.value >= 5).length;
  const ones = dice.filter((die) => die.value === 1).length;
  const glitch = ones > dice.length / 2;
  const noun = hits === 1 ? 'hit' : 'hits';
  const details = [{ label: 'Ones', value: `${ones} of ${dice.length}` }];
  if (dice.length > pool) details.push({ label: 'Extra dice', value: String(dice.length - pool) });
  return {
    total: String(hits),
    verdict: !glitch ? noun : hits === 0 ? 'Critical glitch' : `${noun}, but a glitch`,
    details,
    dimmed: new Set(dice.keys().filter((i) => dice[i]!.value < 5)),
  };
}
