import { useEffect, useState } from 'react';
import { SLOW_AFTER_MS } from '../api/wake';

/** Turns true when something has been busy for longer than a normal request takes. */
export function useIsSlow(busy: boolean, after = SLOW_AFTER_MS): boolean {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setSlow(true), after);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [busy, after]);

  return slow;
}
