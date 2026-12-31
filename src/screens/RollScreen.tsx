import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Table } from '../components/Table';
import type { DieId } from '../dice/kinds';
import {
  layOut,
  MAX_THROW_MS,
  rollDie,
  throwOntoTable,
  type RolledDie,
  type TableDie,
} from '../dice/roll';
import type { Outcome } from '../rules/outcome';

interface Props {
  /** Dice that lie on the table before the roll. */
  waiting: readonly DieId[];
  /** Rolls the dice. By default each waiting die once. */
  roll?: () => RolledDie[];
  /** Runs again when settings change, so a forgotten bonus needs no second roll. */
  evaluate: (dice: readonly RolledDie[]) => Outcome;
  /** Dice on the table are cleared when this changes. By default the waiting dice. */
  setup?: string;
  action?: string;
  aside?: ReactNode;
  children: ReactNode;
}

const isRolled = (die: TableDie): die is TableDie & RolledDie => die.value !== null;

export function RollScreen(props: Props) {
  const { waiting, evaluate, action = 'Roll', aside, children } = props;
  const waitingKey = waiting.join();
  const setup = props.setup ?? waitingKey;
  const roll = props.roll ?? (() => waiting.map(rollDie));

  const [thrown, setThrown] = useState<{ setup: string; dice: TableDie[] } | null>(null);
  const [rolling, setRolling] = useState(false);
  const laidOut = useMemo(
    () => layOut(waitingKey === '' ? [] : (waitingKey.split(',') as DieId[])),
    [waitingKey],
  );
  const current = thrown?.setup === setup ? thrown : null;

  // Results stay hidden until the last die has stopped.
  useEffect(() => {
    if (!rolling || !thrown) return;
    const longest = Math.max(...thrown.dice.map((die) => die.throw?.duration ?? 0));
    const timer = setTimeout(() => setRolling(false), Math.min(longest, MAX_THROW_MS));
    return () => clearTimeout(timer);
  }, [thrown, rolling]);

  const start = () => {
    const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    setThrown({ setup, dice: throwOntoTable(roll(), performance.now(), animate) });
    setRolling(animate);
  };

  const outcome = current && !rolling ? evaluate(current.dice.filter(isRolled)) : null;
  return (
    <>
      <Table dice={current?.dice ?? laidOut} dimmed={outcome?.dimmed} />
      <section className="controls">
        <div className="result">
          <output>
            {outcome?.total !== undefined && <strong>{outcome.total}</strong>}
            <span className="meaning">
              {outcome?.verdict && <em>{outcome.verdict}</em>}
              {outcome && outcome.details.length > 0 && (
                <span className="details">
                  {outcome.details.map(({ label, value }) => (
                    <span key={label}>
                      {label} {value !== undefined && <b>{value}</b>}
                    </span>
                  ))}
                </span>
              )}
            </span>
          </output>
          {aside}
        </div>
        {children}
        <button type="button" className="roll" disabled={waiting.length === 0} onClick={start}>
          {action}
        </button>
      </section>
    </>
  );
}
