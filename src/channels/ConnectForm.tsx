import { useState, type ReactNode, type SubmitEvent } from 'react';
import { ApiError, errorMessage, type ChannelInfo } from '../api/client';
import { callAwake } from '../auth/session';
import { useGuard } from '../auth/useGuard';
import { Field } from '../ui/Field';

type Props = {
  channel: ChannelInfo['channel'];
  title: string;
  /** The names in the API with their labels. */
  keys: { name: string; label: string }[];
  /** How the owner gets the keys. */
  children: ReactNode;
  onConnected: () => Promise<void>;
};

/** The keys stay in this form until they are sent. The server never shows them again. */
export function ConnectForm({ channel, title, keys, children, onConnected }: Props) {
  const guard = useGuard();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<string | null>(null);

  async function connect(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setBusy(true);
    setErrors({});
    setProblem(null);
    try {
      await guard(callAwake(`/channels/${channel}`, { method: 'POST', body }));
      form.reset();
      await onConnected();
    } catch (error) {
      setErrors(error instanceof ApiError ? error.fields : {});
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel" aria-label={title}>
      <h2>{title}</h2>
      {children}
      <form onSubmit={(event) => void connect(event)} noValidate>
        {keys.map(({ name, label }) => (
          <Field
            key={name}
            name={name}
            label={label}
            type="password"
            autoComplete="off"
            error={errors[name]}
          />
        ))}
        <button type="submit" className="primary" aria-disabled={busy}>
          {busy ? 'Connecting…' : title}
        </button>
        {problem && (
          <p role="alert" className="problem">
            {problem}
          </p>
        )}
      </form>
    </section>
  );
}
