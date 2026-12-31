import { useEffect, useRef, useState } from 'react';
import { Choice, type Option } from '../components/fields';
import { Minus, Plus } from '../components/icons';
import { signed } from '../rules/outcome';
import {
  changeValue,
  MAX_PLAYERS,
  MIN_PLAYERS,
  newCounter,
  parseCounter,
  type Counter,
} from '../rules/counter';
import { usePress } from '../usePress';
import { useStored } from '../useStored';
import { useWakeLock } from '../useWakeLock';

interface Props {
  storageKey: string;
  unit: 'life' | 'points';
  initial: Counter;
  /** Offers a choice of starting values if there is more than one. */
  starts: readonly number[];
  /** Turns the far half of the board towards the players sitting there. */
  faceToFace: boolean;
}

const PLAYER_COUNTS: Option<number>[] = Array.from(
  { length: MAX_PLAYERS - MIN_PLAYERS + 1 },
  (_, i) => ({ id: MIN_PLAYERS + i, name: String(MIN_PLAYERS + i) }),
);

export function CounterScreen({ storageKey, unit, initial, starts, faceToFace }: Props) {
  const [counter, setCounter] = useStored(storageKey, initial, parseCounter);
  const dialog = useRef<HTMLDialogElement>(null);
  const [game, setGame] = useState(0);
  const [players, setPlayers] = useState(counter.values.length);
  const [start, setStart] = useState(counter.start);
  useWakeLock();

  const count = counter.values.length;
  // Two players share the length of the table, more sit in rows of two.
  const rows = count === 2 ? 2 : Math.ceil(count / 2);
  const isFar = (player: number) => {
    const row = count === 2 ? player : Math.floor((player + (count % 2)) / 2);
    return row < Math.floor(rows / 2);
  };

  const open = () => {
    setPlayers(count);
    setStart(counter.start);
    dialog.current?.showModal();
  };
  const begin = () => {
    setCounter(newCounter(players, start));
    setGame(game + 1);
    dialog.current?.close();
  };

  return (
    <>
      <div className={count === 2 ? 'stage board duel' : 'stage board'}>
        {counter.values.map((value, i) => (
          <Player
            key={`${game}/${i}`}
            number={i + 1}
            value={value}
            unit={unit}
            className={[
              count % 2 === 1 && i === 0 ? 'wide' : '',
              faceToFace && isFar(i) ? 'far' : '',
            ].join(' ')}
            onChange={(delta) => setCounter((current) => changeValue(current, i, delta))}
          />
        ))}
      </div>
      <section className="controls counter">
        <span>Hold for 10</span>
        <button type="button" className="new-game" onClick={open}>
          New game
        </button>
      </section>

      <dialog ref={dialog} aria-label="New game">
        <h2>New game</h2>
        <Choice
          label="Players"
          name="players"
          options={PLAYER_COUNTS}
          value={players}
          onChange={setPlayers}
        />
        {starts.length > 1 && (
          <Choice
            label={`Starting ${unit}`}
            name="start"
            options={starts.map((id) => ({ id, name: String(id) }))}
            value={start}
            onChange={setStart}
          />
        )}
        <div className="buttons">
          <button type="button" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button type="button" className="primary" onClick={begin}>
            Start
          </button>
        </div>
      </dialog>
    </>
  );
}

interface PlayerProps {
  number: number;
  value: number;
  unit: string;
  className: string;
  onChange: (delta: number) => void;
}

const RECENT_MS = 2500;

function Player({ number, value, unit, className, onChange }: PlayerProps) {
  // Adds up quick changes, so that everyone can see how much was lost or gained.
  const [recent, setRecent] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setRecent(0), RECENT_MS);
    return () => clearTimeout(timer);
  }, [value]);

  const change = (delta: number) => {
    onChange(delta);
    setRecent((sum) => sum + delta);
  };
  const minus = usePress({ onTap: () => change(-1), onHold: () => change(-10), repeat: 700 });
  const plus = usePress({ onTap: () => change(1), onHold: () => change(10), repeat: 700 });

  return (
    <section className={`player p${number} ${className}`} aria-label={`Player ${number}`}>
      <button type="button" aria-label={`Player ${number}: lose 1 ${unit}`} {...minus}>
        <Minus />
      </button>
      <button type="button" aria-label={`Player ${number}: gain 1 ${unit}`} {...plus}>
        <Plus />
      </button>
      <output>
        {String(value).replace('-', '−')}
        <small>{recent === 0 ? '' : signed(recent)}</small>
      </output>
    </section>
  );
}
