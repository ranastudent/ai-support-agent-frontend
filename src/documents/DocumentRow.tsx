import { useRef, useState } from 'react';
import { errorMessage, type DocumentInfo } from '../api/client';
import { STATUS_LABELS } from './documents';

type Props = {
  document: DocumentInfo;
  onRetry: () => Promise<void>;
  onDelete: () => Promise<void>;
};

export function DocumentRow({ document, onRetry, onDelete }: Props) {
  const { filename, status, pageCount, error } = document;
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const deleteButton = useRef<HTMLButtonElement>(null);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await action();
    } catch (reason) {
      setProblem(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li>
      <strong>{filename}</strong>
      <p className="document-state">
        <span className="state" data-status={status}>
          {STATUS_LABELS[status]}
        </span>
        {pageCount !== null && ` · ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}`}
      </p>
      {error && <p className={status === 'failed' ? 'problem' : 'hint'}>{error}</p>}
      {confirming && <p>Delete this document and its text? This cannot be undone.</p>}
      <div className="actions">
        {confirming ? (
          <>
            <button
              type="button"
              // The button that had the focus is gone, so this one takes it.
              autoFocus
              onClick={() => {
                setConfirming(false);
                setTimeout(() => deleteButton.current?.focus());
              }}
            >
              Keep it
            </button>
            <button type="button" aria-disabled={busy} onClick={() => void run(onDelete)}>
              {busy ? 'Deleting…' : 'Yes, delete it'}
            </button>
          </>
        ) : (
          <>
            {status === 'failed' && (
              <button
                type="button"
                aria-label={`Retry ${filename}`}
                aria-disabled={busy}
                onClick={() => void run(onRetry)}
              >
                Retry
              </button>
            )}
            <button
              ref={deleteButton}
              type="button"
              aria-label={`Delete ${filename}`}
              onClick={() => setConfirming(true)}
            >
              Delete
            </button>
          </>
        )}
      </div>
      {problem && (
        <p role="alert" className="problem">
          {problem}
        </p>
      )}
    </li>
  );
}
