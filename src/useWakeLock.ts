import { useEffect } from 'react';

/** Keeps the screen on while the calling component is shown. */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let active = true;
    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (active) lock = next;
        else await next.release();
      } catch {
        // Not supported or refused, for example in battery saver mode.
      }
    };
    void request();
    // The system drops the lock whenever the app goes to the background.
    document.addEventListener('visibilitychange', request);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', request);
      void lock?.release();
    };
  }, []);
}
