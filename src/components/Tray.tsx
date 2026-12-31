import { useEffect, useRef } from 'react';
import { KIND_IDS, KINDS, type KindId } from '../dice/kinds';
import { drawDie } from '../dice/render';
import { MAX_DICE, notation, poolSize, type Pool } from '../dice/roll';

interface Props {
  pool: Pool;
  onChange: (id: KindId, delta: 1 | -1) => void;
}

export function Tray({ pool, onChange }: Props) {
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
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path d="M2 8h12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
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
