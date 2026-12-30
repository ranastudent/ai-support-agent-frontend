import { useRef, useState, type SubmitEvent } from 'react';
import { errorMessage } from '../api/client';
import { Field } from '../ui/Field';
import { useIsSlow } from '../ui/useIsSlow';
import { ACCEPT, findProblem } from './documents';

export function UploadForm({ onUpload }: { onUpload: (file: File) => Promise<void> }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const slow = useIsSlow(busy);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const file = input.current?.files?.[0];
    const found = file ? findProblem(file) : 'Choose a file first.';
    setProblem(found);
    if (!file || found) {
      input.current?.focus();
      return;
    }
    setBusy(true);
    try {
      await onUpload(file);
      if (input.current) input.current.value = '';
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel" noValidate onSubmit={(event) => void submit(event)}>
      <h2>Upload a file</h2>
      <p>
        PDF, TXT, Markdown (.md) or CSV, at most 10 MB. A PDF can have 100 pages. You can keep 20
        documents and upload 10 per hour. Scanned pages without text cannot be read.
      </p>
      <p>Bengali text in a PDF is often read wrongly. Use a TXT or CSV file for Bengali.</p>
      <p>
        <strong>
          Do not upload private or personal information. Google&apos;s free AI plan may use the text
          to improve its products.
        </strong>
      </p>
      <Field
        ref={input}
        label="File"
        type="file"
        accept={ACCEPT}
        disabled={busy}
        error={problem ?? undefined}
        onChange={(event) => {
          const file = event.target.files?.[0];
          setProblem(file ? findProblem(file) : null);
        }}
      />
      <button type="submit" className="primary" aria-disabled={busy}>
        {busy ? 'Uploading…' : 'Upload'}
      </button>
      <p role="status" className="hint">
        {slow && 'Still working. A big file or a sleeping server can take a minute or more.'}
      </p>
      {/* The field shows the problem too. This line only reads it out. */}
      {problem && (
        <p role="alert" className="visually-hidden">
          {problem}
        </p>
      )}
    </form>
  );
}
