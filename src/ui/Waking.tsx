import { useEffect, useState, type CSSProperties } from 'react';
import { SLOW_AFTER_MS, waitedMs } from '../api/wake';
import { useOnline } from '../pwa/useOnline';
import './waking.css';

/** The free server needed 35 seconds when this was measured. A countdown should not end too early. */
const EXPECTED_SECONDS = 40;

/** This text appears only after `SLOW_AFTER_MS`. The server may have been asked before that. */
const readStart = () => Date.now() - Math.max(SLOW_AFTER_MS, waitedMs());

/** Counts down while the free server starts. The page goes on by itself when it answers. */
export function Waking({ what = 'The server' }: { what?: string }) {
  const [startedAt] = useState(readStart);
  const [now, setNow] = useState(Date.now);
  const online = useOnline();
  const left = Math.max(0, Math.ceil(EXPECTED_SECONDS - (now - startedAt) / 1000));
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!online) return 'You are offline. This goes on by itself when the connection is back.';
  return (
    <span className="waking">
      {/* A screen reader would read every number aloud. */}
      <span
        className="waking-ring"
        aria-hidden="true"
        data-late={left === 0}
        style={{ '--left': left / EXPECTED_SECONDS } as CSSProperties}
      >
        {left || ''}
      </span>
      <span>
        {left > 0
          ? `${what} is waking up. It starts by itself, so there is no need to reload.`
          : `${what} is waking up and almost ready.`}
      </span>
    </span>
  );
}
