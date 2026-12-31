import { useEffect, useState } from 'react';
import { errorMessage } from '../api/client';
import { useGuard } from '../auth/useGuard';
import { canNotify, isNotified, turnOffNotifications, turnOnNotifications } from './notifications';
import './pwa.css';

const BLOCKED = 'Your browser blocks them. Allow notifications for this site in its settings.';

/** Turns notifications on and off for this phone or computer. */
export function Notifications() {
  const guard = useGuard();
  const [on, setOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    isNotified().then(
      (value) => current && setOn(value),
      () => current && setOn(false),
    );
    return () => {
      current = false;
    };
  }, []);

  if (!canNotify() || on === null) return null;

  async function change() {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      if (on) {
        await guard(turnOffNotifications());
        setOn(false);
      } else {
        const allowed = await guard(turnOnNotifications());
        setOn(allowed);
        if (!allowed) setProblem(BLOCKED);
      }
    } catch (error) {
      setOn(await isNotified());
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="install" aria-labelledby="notifications-heading">
      <span className="bell" data-on={on} aria-hidden="true">
        <svg width="32" height="32" viewBox="0 0 20 20" fill="none">
          <path
            d="M10 2.5a4.5 4.5 0 0 0-4.5 4.5c0 4-2 5.5-2 6.5h13c0-1-2-2.5-2-6.5A4.5 4.5 0 0 0 10 2.5ZM8.25 16a1.75 1.75 0 0 0 3.5 0"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <div>
        <h2 id="notifications-heading">
          {on ? 'This device tells you' : 'Hear about new tickets'}
        </h2>
        <p>
          {on
            ? 'You get a notification for each new ticket and each customer who needs a person.'
            : 'Get a notification on this device when a customer needs you, also when the app is closed.'}
        </p>
        {problem && (
          <p role="alert" className="problem">
            {problem}
          </p>
        )}
      </div>
      <button
        type="button"
        className={on ? undefined : 'primary'}
        aria-disabled={busy}
        onClick={() => void change()}
      >
        {on ? 'Turn off' : 'Turn on notifications'}
      </button>
    </section>
  );
}
