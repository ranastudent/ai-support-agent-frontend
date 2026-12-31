import { useEffect, useRef } from 'react';

/** A page that was forgotten must not keep the free server and its database busy. */
const FORGOTTEN_AFTER_MS = 30 * 60_000;

/**
 * Asks for news again and again while the page is visible. `null` asks for nothing. It stops after
 * half an hour and starts again when `activity` changes or the visitor comes back.
 */
export function usePolling(ask: () => Promise<unknown>, everyMs: number | null, activity: unknown) {
  const latest = useRef(ask);
  useEffect(() => {
    latest.current = ask;
  });

  useEffect(() => {
    if (everyMs === null) return;
    let startedAt = Date.now();
    let asking = false;
    const run = () => {
      if (asking || document.visibilityState !== 'visible') return;
      if (Date.now() - startedAt > FORGOTTEN_AFTER_MS) return;
      asking = true;
      latest
        .current()
        // The next round tries again.
        .catch(() => {})
        .finally(() => (asking = false));
    };
    const comeBack = () => {
      startedAt = Date.now();
      run();
    };
    const timer = setInterval(run, everyMs);
    document.addEventListener('visibilitychange', comeBack);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', comeBack);
    };
  }, [everyMs, activity]);
}
