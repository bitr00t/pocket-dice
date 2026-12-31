import { useEffect, useRef } from 'react';
import { KIND_IDS, KINDS, type KindId } from '../dice/kinds';
import { drawDie } from '../dice/render';
import { signed } from '../rules/outcome';
import { MAX_DICE, notation, poolSize, type Pool } from '../rules/pool';
import { Minus } from './icons';

interface Props {
  pool: Pool;
  onChange: (id: KindId, delta: 1 | -1) => void;
  bonus: number;
  onBonus: (bonus: number) => void;
}

export function Tray({ pool, onChange, bonus, onBonus }: Props) {
  const full = poolSize(pool) >= MAX_DICE;
  return (
    <div className="tray" role="group" aria-label="Choose dice">
      {KIND_IDS.map((id) => (
        <div key={id} className={pool[id] > 0 ? 'slot chosen' : 'slot'}>
          {pool[id] > 0 && (
            <button
              type="button"
              className="remove"
              aria-label={`Remove one ${id}`}
              onClick={() => onChange(id, -1)}
            >
              <Minus />
            </button>
          )}
          <button
            type="button"
            className="add"
            disabled={full}
            aria-label={`Add one ${id}, ${KINDS[id].range}. ${pool[id]} chosen`}
            onClick={() => onChange(id, 1)}
          >
            <Icon id={id} />
            <span>{notation(id, pool[id])}</span>
          </button>
        </div>
      ))}
      <div className={bonus === 0 ? 'slot' : 'slot chosen'}>
        <button
          type="button"
          className="remove"
          aria-label="Lower the bonus"
          onClick={() => onBonus(bonus - 1)}
        >
          <Minus />
        </button>
        <button
          type="button"
          className="add"
          aria-label={`Raise the bonus, now ${signed(bonus)}`}
          onClick={() => onBonus(bonus + 1)}
        >
          <b className="bonus">{bonus === 0 ? '+0' : signed(bonus)}</b>
          <span>Bonus</span>
        </button>
      </div>
    </div>
  );
}

function Icon({ id }: { id: KindId }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const kind = KINDS[id];
    const plain = { ...kind, label: () => '' };
    drawDie(canvas.current!, plain, { key: id, kind: id, value: null, throw: null }, 34, 0);
  }, [id]);
  return <canvas ref={canvas} aria-hidden="true" />;
}
