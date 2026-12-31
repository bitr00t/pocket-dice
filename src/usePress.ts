import { useEffect, useRef } from 'react';

interface Press {
  onTap: () => void;
  onHold: () => void;
  /** Milliseconds between repeats while the button is held. */
  repeat: number;
}

const HOLD_DELAY = 450;

/** Button handlers for a tap that turns into a repeating action when held. */
export function usePress({ onTap, onHold, repeat }: Press) {
  const hold = useRef(onHold);
  const timer = useRef(0);
  const held = useRef(false);

  useEffect(() => {
    hold.current = onHold;
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  const stop = () => clearTimeout(timer.current);
  const start = () => {
    stop();
    held.current = false;
    const fire = () => {
      held.current = true;
      hold.current();
      timer.current = window.setTimeout(fire, repeat);
    };
    timer.current = window.setTimeout(fire, HOLD_DELAY);
  };

  return {
    onPointerDown: start,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
    onClick: () => {
      if (!held.current) onTap();
      held.current = false;
    },
  };
}
