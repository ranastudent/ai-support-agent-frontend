import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from 'react';
import { ApiError, UnreachableError } from '../api/client';
import { wakeServer } from '../api/wake';
import { useIsSlow } from '../ui/useIsSlow';

type Props = {
  submitLabel: string;
  busyLabel: string;
  onSubmit: (values: Record<string, string>) => Promise<void>;
  children: (errors: Record<string, string>) => ReactNode;
};

export function AuthForm({ submitLabel, busyLabel, onSubmit, children }: Props) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const form = useRef<HTMLFormElement>(null);
  const slow = useIsSlow(busy);

  useEffect(() => {
    // Submitting reports the problem if the server does not wake up.
    wakeServer().catch(() => undefined);
  }, []);

  useEffect(() => {
    form.current?.querySelector<HTMLElement>('[aria-invalid]')?.focus();
  }, [errors]);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values: Record<string, string> = {};
    new FormData(event.currentTarget).forEach((value, name) => {
      if (typeof value === 'string') values[name] = value;
    });

    setBusy(true);
    setMessage(null);
    setErrors({});
    try {
      await onSubmit(values);
    } catch (error) {
      const fields = error instanceof ApiError ? error.fields : {};
      const known = error instanceof ApiError || error instanceof UnreachableError;
      setErrors(fields);
      if (Object.keys(fields).length === 0)
        setMessage(known ? error.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form ref={form} noValidate onSubmit={(event) => void submit(event)}>
      {children(errors)}
      {message && (
        <p role="alert" className="problem">
          {message}
        </p>
      )}
      <button type="submit" className="primary" aria-disabled={busy}>
        {busy ? busyLabel : submitLabel}
      </button>
      <p role="status" className="hint">
        {slow && 'The server is waking up. This can take about a minute.'}
      </p>
    </form>
  );
}
