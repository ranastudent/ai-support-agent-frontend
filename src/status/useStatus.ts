import { useCallback, useEffect, useState } from 'react';
import { fetchStatus, type StatusReport } from '../api/client';

export type StatusState =
  { phase: 'checking' | 'waking' | 'unreachable' } | { phase: 'done'; report: StatusReport };

/** The free server sleeps when idle and needs about a minute to wake up. */
export const SLOW_AFTER_MS = 4_000;
export const RETRY_EVERY_MS = 5_000;
export const GIVE_UP_AFTER_MS = 120_000;

export function useStatus() {
  const [state, setState] = useState<StatusState>({ phase: 'checking' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    const slowTimer = setTimeout(() => setState({ phase: 'waking' }), SLOW_AFTER_MS);
    const giveUpTimer = setTimeout(() => {
      stop();
      setState({ phase: 'unreachable' });
    }, GIVE_UP_AFTER_MS);

    function stop() {
      controller.abort();
      clearTimeout(slowTimer);
      clearTimeout(giveUpTimer);
      clearTimeout(retryTimer);
    }

    async function check() {
      try {
        const report = await fetchStatus(controller.signal);
        if (controller.signal.aborted) return;
        stop();
        setState({ phase: 'done', report });
      } catch {
        if (controller.signal.aborted) return;
        retryTimer = setTimeout(() => void check(), RETRY_EVERY_MS);
      }
    }

    void check();
    return stop;
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ phase: 'checking' });
    setAttempt((value) => value + 1);
  }, []);

  return { state, retry };
}
