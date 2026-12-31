import type { DieId } from '../dice/kinds';
import type { RolledDie } from '../dice/roll';
import { indexOfBest, type Outcome } from './outcome';

/** Tens dice first, then the ones die. `extra` is negative for penalty dice. */
export const cthulhuDice = (extra: number): DieId[] => [
  ...Array.from({ length: 1 + Math.abs(extra) }, (): DieId => 'd10-0'),
  'units',
];

/** Success levels of the 7th edition. */
export function successLevel(rolled: number, skill: number): string {
  if (rolled === 1) return 'Critical success';
  if (rolled === 100 || (skill < 50 && rolled >= 96)) return 'Fumble';
  if (rolled <= Math.floor(skill / 5)) return 'Extreme success';
  if (rolled <= Math.floor(skill / 2)) return 'Hard success';
  return rolled <= skill ? 'Regular success' : 'Failure';
}

export function evaluateCthulhu(
  dice: readonly RolledDie[],
  skill: number,
  extra: number,
): Outcome {
  const units = dice.at(-1)!.value;
  // 00 and 0 read as 100, so each tens die has to be judged together with the ones.
  const results = dice.slice(0, -1).map((tens) => tens.value + units || 100);
  const kept = indexOfBest(results, extra < 0 ? 'high' : 'low');
  const rolled = results[kept]!;
  return {
    total: String(rolled),
    verdict: successLevel(rolled, skill),
    details: [
      { label: 'Regular', value: String(skill) },
      { label: 'Hard', value: String(Math.floor(skill / 2)) },
      { label: 'Extreme', value: String(Math.floor(skill / 5)) },
    ],
    dimmed: new Set(results.keys().filter((i) => i !== kept)),
  };
}
