import { useEffect, useMemo, useState } from 'react';
import { Table } from './components/Table';
import { Tray } from './components/Tray';
import type { KindId } from './dice/kinds';
import {
  changePool,
  EMPTY_POOL,
  layOut,
  MAX_THROW_MS,
  parsePool,
  poolSize,
  rollPool,
  summarize,
  type Pool,
  type TableDie,
} from './dice/roll';
import { load, save } from './storage';
import { useTheme, type Theme } from './useTheme';

const THEMES: { id: Theme; name: string }[] = [
  { id: 'light', name: 'Light' },
  { id: 'dark', name: 'Dark' },
];

export function App() {
  const [theme, setTheme] = useTheme();
  const [pool, setPool] = useState<Pool>(() => parsePool(load('pool')) ?? { ...EMPTY_POOL, d20: 1 });
  const [dice, setDice] = useState<TableDie[]>(() => layOut(pool));
  const [rolling, setRolling] = useState(false);

  // Results stay hidden until the last die has stopped.
  useEffect(() => {
    if (!rolling) return;
    const longest = Math.max(...dice.map((die) => die.throw?.duration ?? 0));
    const timer = setTimeout(() => setRolling(false), Math.min(longest, MAX_THROW_MS));
    return () => clearTimeout(timer);
  }, [dice, rolling]);

  const result = useMemo(() => (rolling ? null : summarize(dice)), [dice, rolling]);

  const updatePool = (next: Pool) => {
    if (next === pool) return;
    setPool(next);
    save('pool', next);
    setDice(layOut(next));
    setRolling(false);
  };
  const change = (id: KindId, delta: 1 | -1) => updatePool(changePool(pool, id, delta));

  const roll = () => {
    const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    setDice(rollPool(pool, performance.now(), animate));
    setRolling(animate);
  };

  const empty = poolSize(pool) === 0;
  return (
    <main>
      <header>
        <h1>Pocket Dice</h1>
        <fieldset className="themes">
          <legend>Theme</legend>
          {THEMES.map(({ id, name }) => (
            <label key={id}>
              <input
                type="radio"
                name="theme"
                value={id}
                checked={theme === id}
                onChange={() => setTheme(id)}
              />
              <span>{name}</span>
            </label>
          ))}
        </fieldset>
      </header>

      <Table dice={dice} />

      <section className="controls">
        <div className="result">
          <output className="total" aria-label="Total">
            {result?.total ?? ''}
          </output>
          {result && result.subtotals.length > 1 && (
            <ul>
              {result.subtotals.map(({ notation, text }) => (
                <li key={notation}>
                  {notation} <b>{text}</b>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className="clear"
            disabled={empty}
            onClick={() => updatePool(EMPTY_POOL)}
          >
            Clear
          </button>
        </div>
        <Tray pool={pool} onChange={change} />
        <button type="button" className="roll" disabled={empty} onClick={roll}>
          Roll
        </button>
      </section>
    </main>
  );
}
