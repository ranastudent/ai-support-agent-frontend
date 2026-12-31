import { useState } from 'react';
import { Link } from 'react-router';
import { ApiError, errorMessage } from '../api/client';
import { useAuth } from '../auth/auth-context';
import { callAwake } from '../auth/session';
import { useGuard } from '../auth/useGuard';
import { turnOffNotifications } from '../pwa/notifications';
import { Field } from '../ui/Field';
import './account.css';

export function AccountPage() {
  const { state } = useAuth();
  if (state.phase !== 'loggedIn') return null;
  const { business, user } = state.account;
  return (
    <>
      <title>Your data · AI Support Agent</title>
      <h1>Your data</h1>
      <p className="lead">
        Take a copy of everything, or delete it. The <Link to="/privacy">privacy policy</Link> says
        what is stored and for how long.
      </p>
      <Download name={business.name} />
      <DeleteBusiness name={business.name} hasPassword={user.hasPassword} />
    </>
  );
}

function Download({ name }: { name: string }) {
  const guard = useGuard();
  const [phase, setPhase] = useState<'idle' | 'busy' | 'done'>('idle');
  const [problem, setProblem] = useState<string | null>(null);

  async function download() {
    if (phase === 'busy') return;
    setPhase('busy');
    setProblem(null);
    try {
      const data = await guard(callAwake('/business/export'));
      saveFile(JSON.stringify(data, null, 2), `${fileName(name)}-${today()}.json`);
      setPhase('done');
    } catch (error) {
      setProblem(errorMessage(error));
      setPhase('idle');
    }
  }

  return (
    <section className="panel" aria-labelledby="download-heading">
      <h2 id="download-heading">Download a copy</h2>
      <p>
        Orders, conversations, tickets, products, settings and the text of your documents, in one
        file. It holds phone numbers and addresses of customers, so keep it in a safe place.
        Recordings and pictures are not in it.
      </p>
      {problem && (
        <p role="alert" className="problem">
          {problem}
        </p>
      )}
      <p className="actions">
        <button
          type="button"
          className="primary"
          aria-disabled={phase === 'busy'}
          onClick={() => void download()}
        >
          {phase === 'busy' ? 'Collecting your data…' : 'Download my data'}
        </button>
        {phase === 'done' && (
          <span role="status" className="saved">
            Downloaded
          </span>
        )}
      </p>
    </section>
  );
}

function DeleteBusiness({ name, hasPassword }: { name: string; hasPassword: boolean }) {
  const guard = useGuard();
  const { deleteBusiness } = useAuth();
  const [typed, setTyped] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<unknown>(null);
  const fields = problem instanceof ApiError ? problem.fields : {};
  const matches = typed.trim() === name.trim();

  async function remove() {
    if (busy || !matches) return;
    setBusy(true);
    setProblem(null);
    try {
      await guard(deleteBusiness({ businessName: typed, ...(hasPassword && { password }) }));
    } catch (error) {
      setProblem(error);
      setBusy(false);
      return;
    }
    // Takes the subscription out of this browser. The server has already forgotten it.
    await turnOffNotifications().catch(() => {});
  }

  return (
    <form
      className="panel danger-zone"
      noValidate
      aria-labelledby="delete-heading"
      onSubmit={(event) => {
        event.preventDefault();
        void remove();
      }}
    >
      <h2 id="delete-heading">Delete the business</h2>
      <p>
        This deletes your account, documents, conversations, tickets, products and orders, and
        disconnects your channels. The chat on your website stops at once. Nobody can bring it back,
        so download a copy first.
      </p>
      <Field
        label={`Type "${name}" to confirm`}
        value={typed}
        autoComplete="off"
        error={fields.businessName}
        onChange={(event) => setTyped(event.target.value)}
      />
      {hasPassword && (
        <Field
          label="Your password"
          type="password"
          autoComplete="current-password"
          value={password}
          error={fields.password}
          onChange={(event) => setPassword(event.target.value)}
        />
      )}
      {problem !== null && !fields.businessName && !fields.password && (
        <p role="alert" className="problem">
          {errorMessage(problem)}
        </p>
      )}
      <button type="submit" className="danger" aria-disabled={busy || !matches}>
        {busy ? 'Deleting…' : 'Delete everything'}
      </button>
    </form>
  );
}

function saveFile(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // The browser needs the address until it has started the download.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const today = () => new Date().toLocaleDateString('en-CA');
/** Keeps Bengali letters, and leaves out what a file name cannot hold. */
const fileName = (name: string) =>
  name.replace(/[^\p{Letter}\p{Mark}\p{Number}]+/gu, '-').replace(/^-|-$/g, '') || 'business';
