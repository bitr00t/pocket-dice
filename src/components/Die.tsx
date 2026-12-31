import { useEffect, useRef } from 'react';
import { KINDS } from '../dice/kinds';
import { drawDie } from '../dice/render';
import type { TableDie } from '../dice/roll';

interface Props {
  die: TableDie;
  size: number;
  dimmed: boolean;
}

export function Die({ die, size, dimmed }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const kind = KINDS[die.kind];

  useEffect(() => {
    let frame = 0;
    const draw = () => {
      if (!canvas.current) return;
      if (drawDie(canvas.current, kind, die, size, performance.now())) {
        frame = requestAnimationFrame(draw);
      }
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [die, kind, size]);

  return (
    <canvas
      ref={canvas}
      className={die.value === null || dimmed ? 'die faint' : 'die'}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}
