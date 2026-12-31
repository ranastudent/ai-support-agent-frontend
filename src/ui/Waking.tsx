import { useEffect, useState, type CSSProperties } from 'react';
import { waitedMs } from '../api/wake';
import './waking.css';

/** The free server needed 35 seconds when this was measured. A countdown should not end too early. */
const EXPECTED_SECONDS = 40;

const readSecondsLeft = () => Math.max(0, Math.ceil(EXPECTED_SECONDS - waitedMs() / 1000));

/** Counts down while the free server starts. The page goes on by itself when it answers. */
export function Waking({ what = 'The server' }: { what?: string }) {
  const [left, setLeft] = useState(readSecondsLeft);
  useEffect(() => {
    const timer = setInterval(() => setLeft(readSecondsLeft()), 1000);
    return () => clearInterval(timer);
  }, []);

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
