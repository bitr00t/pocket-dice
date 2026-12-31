import { useLayoutEffect, useRef, useState } from 'react';
import { cellSize, type TableDie } from '../dice/roll';
import { Die } from './Die';

const MAX_DIE = 260;

export function Table({ dice }: { dice: readonly TableDie[] }) {
  const table = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const element = table.current!;
    const measure = () => setSpace({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const size = cellSize(dice.length, space.width, space.height, MAX_DIE);
  return (
    <div className="table" ref={table}>
      {dice.length === 0 && <p>Add dice below, then roll.</p>}
      {size > 0 && dice.map((die) => <Die key={die.key} die={die} size={size} />)}
    </div>
  );
}
