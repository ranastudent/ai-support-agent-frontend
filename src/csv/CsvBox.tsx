import { useId, useState } from 'react';
import { errorMessage, type ImportResult } from '../api/client';
import { callAwake } from '../auth/session';
import { useGuard } from '../auth/useGuard';
import { Icon } from '../ui/Icon';
import { saveFile } from '../ui/saveFile';
import './csv.css';

type Props = {
  /** Where the API reads and writes the list. */
  path: string;
  /** Plural, such as "orders". */
  what: string;
  /** What a file needs, in words. */
  hint: string;
  onDone: () => Promise<unknown>;
};

type Step =
  | { phase: 'idle' }
  | { phase: 'checked'; file: File; result: ImportResult }
  | { phase: 'done'; result: ImportResult };

const rows = (count: number) => (count === 1 ? '1 row' : `${count} rows`);

/** A list goes to a spreadsheet and comes back. Nothing is saved before the owner has seen it. */
export function CsvBox({ path, what, hint, onDone }: Props) {
  const guard = useGuard();
  const id = useId();
  const [step, setStep] = useState<Step>({ phase: 'idle' });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function run(work: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await work();
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const upload = (file: File, check: boolean) =>
    guard(
      callAwake<ImportResult>(`${path}/csv${check ? '?check=true' : ''}`, {
        method: 'POST',
        // A phone gives some files no type, and the API needs none.
        body: file.slice(),
      }),
    );

  const check = (file: File) =>
    run(async () => {
      setStep({ phase: 'idle' });
      setStep({ phase: 'checked', file, result: await upload(file, true) });
    });
  const save = (file: File) =>
    run(async () => {
      const result = await upload(file, false);
      setStep({ phase: 'done', result });
      await onDone();
    });
  const download = () =>
    run(async () => saveFile(await guard(callAwake<Blob>(`${path}/csv`)), `${what}.csv`));

  return (
    <details className="panel csv">
      <summary>
        <Icon path="M3 3.5h14v13H3ZM3 8h14M3 12.2h14M8 3.5v13" />
        Excel or Google Sheets
      </summary>
      <p>{hint}</p>
      <div className="actions">
        <label className="button primary" htmlFor={id} aria-disabled={busy}>
          {busy ? 'One moment…' : 'Choose a CSV file'}
        </label>
        <input
          id={id}
          className="visually-hidden"
          type="file"
          accept=".csv,text/csv,text/comma-separated-values,text/plain"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            // The same file can be chosen again after it was corrected.
            event.target.value = '';
            if (file) void check(file);
          }}
        />
        <button type="button" aria-disabled={busy} onClick={() => void download()}>
          Download all {what}
        </button>
      </div>
      {problem && (
        <p role="alert" className="problem">
          {problem}
        </p>
      )}
      {step.phase === 'checked' && (
        <Preview
          file={step.file}
          result={step.result}
          busy={busy}
          onSave={() => void save(step.file)}
          onCancel={() => setStep({ phase: 'idle' })}
        />
      )}
      {step.phase === 'done' && (
        <p role="status" className="csv-done">
          Done: {step.result.added} added, {step.result.changed} changed
          {step.result.leftOut > 0 && `, ${rows(step.result.leftOut)} left out`}.
        </p>
      )}
    </details>
  );
}

type PreviewProps = {
  file: File;
  result: ImportResult;
  busy: boolean;
  onSave: () => void;
  onCancel: () => void;
};

function Preview({ file, result, busy, onSave, onCancel }: PreviewProps) {
  const { added, changed, same, leftOut, problems, ignoredColumns, sample } = result;
  const names = Object.keys(sample[0] ?? {});
  const good = added + changed;
  return (
    <section className="csv-preview" aria-label={`What is in ${file.name}`}>
      <h3>{file.name}</h3>
      <ul className="csv-counts">
        <li data-kind="added">
          <strong>{added}</strong> new
        </li>
        <li data-kind="changed">
          <strong>{changed}</strong> changed
        </li>
        <li>
          <strong>{same}</strong> the same
        </li>
        <li data-kind="problem">
          <strong>{leftOut}</strong> with a problem
        </li>
      </ul>
      {sample.length > 0 && (
        // A keyboard can scroll it too.
        <div className="csv-table" tabIndex={0} role="group" aria-label="The first rows">
          <table>
            <thead>
              <tr>
                {names.map((name) => (
                  <th key={name} scope="col">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sample.map((row, index) => (
                <tr key={index}>
                  {names.map((name) => (
                    <td key={name}>{row[name]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {problems.length > 0 && (
        <>
          <p>These rows are left out. Correct them in the file, and choose it again.</p>
          <ul className="csv-problems">
            {problems.map(({ line, message }) => (
              <li key={line}>
                <strong>Line {line}</strong> {message}
              </li>
            ))}
          </ul>
        </>
      )}
      {ignoredColumns.length > 0 && (
        <p className="hint">Columns that are not used: {ignoredColumns.join(', ')}</p>
      )}
      <div className="actions">
        {good > 0 && (
          <button type="button" className="primary" aria-disabled={busy} onClick={onSave}>
            Save {rows(good)}
          </button>
        )}
        <button type="button" onClick={onCancel}>
          {good > 0 ? 'Cancel' : 'Close'}
        </button>
      </div>
      {good === 0 && leftOut === 0 && <p>Everything in this file is saved already.</p>}
    </section>
  );
}
