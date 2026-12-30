import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { errorMessage } from '../api/client';
import { useIsSlow } from '../ui/useIsSlow';
import { loadGoogle, onGoogleCredential, type GoogleApi } from './google';

// Google draws the button with a fixed width and accepts only this range.
const MIN_WIDTH = 200;
const MAX_WIDTH = 400;

type Props = {
  onCredential: (credential: string) => Promise<void>;
  /** A problem from an earlier step, shown until the button is used again. */
  problem?: string | null;
};

/** Google's own button. Render it only when there is a `googleClientId`. */
export function GoogleButton({ onCredential, problem = null }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(problem);
  const slow = useIsSlow(busy);

  const receive = useEffectEvent(async (credential: string) => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      await onCredential(credential);
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  });

  useEffect(() => {
    let current = true;
    let google: GoogleApi | null = null;
    let drawnWidth = 0;

    const draw = () => {
      const parent = container.current;
      if (!google || !parent) return;
      const width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, parent.clientWidth));
      if (width === drawnWidth) return;
      drawnWidth = width;
      parent.replaceChildren();
      google.renderButton(parent, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        width,
      });
    };

    const stopListening = onGoogleCredential((credential) => void receive(credential));
    window.addEventListener('resize', draw);
    loadGoogle().then(
      (api) => {
        if (!current) return;
        google = api;
        draw();
      },
      () => {
        if (current) setBlocked(true);
      },
    );
    return () => {
      current = false;
      stopListening();
      window.removeEventListener('resize', draw);
    };
  }, []);

  return (
    <div className="google">
      {blocked ? (
        <p className="hint">
          The Google button could not load. An ad blocker or privacy setting may be blocking it.
        </p>
      ) : (
        <div ref={container} className="google-button" />
      )}
      {message && (
        <p role="alert" className="problem">
          {message}
        </p>
      )}
      <p role="status" className="hint">
        {busy &&
          (slow
            ? 'The server is waking up. This can take about a minute.'
            : 'Checking your Google account…')}
      </p>
    </div>
  );
}
