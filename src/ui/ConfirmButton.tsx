import { useState } from 'react';
import { errorMessage } from '../api/client';

type Props = {
  label: string;
  /** What is lost. Shown before the second click. */
  question: string;
  confirm: string;
  onConfirm: () => Promise<void>;
};

/** A button for something that cannot be undone. It asks once more in the page. */
export function ConfirmButton({ label, question, confirm, onConfirm }: Props) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  if (!asking) {
    return (
      <button type="button" className="quiet" onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }

  async function run() {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await onConfirm();
      setAsking(false);
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="confirm" role="group" aria-label={label}>
      <p>{question}</p>
      {problem && (
        <p role="alert" className="problem">
          {problem}
        </p>
      )}
      <button type="button" autoFocus onClick={() => setAsking(false)}>
        Keep it
      </button>
      <button type="button" className="danger" aria-disabled={busy} onClick={() => void run()}>
        {confirm}
      </button>
    </div>
  );
}
