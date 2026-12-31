import type { DieId } from '../dice/kinds';
import type { RolledDie } from '../dice/roll';
import { indexOfBest, signed, sum, type Outcome } from './outcome';

export type DndRoll = 'normal' | 'advantage' | 'disadvantage' | 'ability';

const DICE: Record<DndRoll, DieId[]> = {
  normal: ['d20'],
  advantage: ['d20', 'd20'],
  disadvantage: ['d20', 'd20'],
  ability: ['d6', 'd6', 'd6', 'd6'],
};
export const dndDice = (roll: DndRoll): DieId[] => DICE[roll];

export function evaluateDnd(
  dice: readonly RolledDie[],
  roll: DndRoll,
  modifier: number,
): Outcome {
  const values = dice.map((die) => die.value);
  if (roll === 'ability') {
    const dropped = indexOfBest(values, 'low');
    return {
      total: String(sum(values) - values[dropped]!),
      details: [{ label: 'Dropped', value: String(values[dropped]) }],
      dimmed: new Set([dropped]),
    };
  }

  const kept = indexOfBest(values, roll === 'disadvantage' ? 'low' : 'high');
  const value = values[kept]!;
  const details = [];
  if (modifier !== 0) {
    details.push({ label: 'Rolled', value: String(value) });
    details.push({ label: 'Modifier', value: signed(modifier) });
  }
  if (values.length > 1) details.push({ label: 'Dropped', value: String(values[1 - kept]) });
  return {
    total: String(value + modifier),
    verdict: value === 20 ? 'Natural 20' : value === 1 ? 'Natural 1' : undefined,
    details,
    dimmed: new Set(values.keys().filter((i) => i !== kept)),
  };
}
