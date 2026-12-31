import { useEffect, useState } from 'react';
import { CHAT_SLOW_AFTER_MS, SLOW_AFTER_MS, waitedMs } from '../api/wake';
import { useOnline } from '../pwa/useOnline';
import './waking.css';

/** The free server usually needs 35 to 50 seconds. */
const LONG_AFTER_SECONDS = 60;

type Props = { what?: string; shownAfter?: number };

/** Counts the seconds while the free server starts. The page goes on by itself when it answers. */
export function Waking({ what = 'The server', shownAfter = SLOW_AFTER_MS }: Props) {
  // This appears a little after the question. A website may have asked the server even earlier.
  const [startedAt] = useState(() => Date.now() - Math.max(shownAfter, waitedMs()));
  const [now, setNow] = useState(Date.now);
  const online = useOnline();
  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!online) return 'You are offline. This goes on by itself when the connection is back.';
  return (
    <span className="waking">
      {/* A screen reader would read every number aloud. */}
      <span className="waking-ring" aria-hidden="true">
        {seconds}
        <small>sec</small>
      </span>
      <span>
        {seconds < LONG_AFTER_SECONDS
          ? `${what} is waking up. It starts by itself, so there is no need to reload.`
          : `${what} is still waking up. It takes a little longer than usual.`}
      </span>
    </span>
  );
}

/** In the chat, a customer has never heard of a sleeping server. This says why they wait. */
export function WakingNote() {
  const online = useOnline();
  return (
    <div className="waking-note">
      {online && (
        <p>
          <strong>Free version</strong> This chat runs on a free server. It falls asleep after 15
          minutes without visitors, and needs up to a minute to wake up.
        </p>
      )}
      <Waking what="The assistant" shownAfter={CHAT_SLOW_AFTER_MS} />
    </div>
  );
}
