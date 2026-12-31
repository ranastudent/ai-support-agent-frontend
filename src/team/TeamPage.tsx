import { useState } from 'react';
import {
  ApiError,
  errorMessage,
  type InviteInput,
  type MemberRole,
  type NewInvitation,
  type Team,
} from '../api/client';
import { ROLE_NAMES, ROLE_RIGHTS } from '../auth/rights';
import { callAwake } from '../auth/session';
import { useGuard } from '../auth/useGuard';
import { useLoad } from '../auth/useLoad';
import { ConfirmButton } from '../ui/ConfirmButton';
import { Field } from '../ui/Field';
import { LoadState } from '../ui/LoadState';
import './team.css';

const ROLES = ['staff', 'manager'] as const;
const day = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const linkFor = ({ token }: NewInvitation) => `${location.origin}/join#${token}`;

export function TeamPage() {
  const guard = useGuard();
  const { data, problem, loading, reload } = useLoad<Team>('/team');
  const [fresh, setFresh] = useState<NewInvitation | null>(null);

  const change = async (method: 'PATCH' | 'DELETE', path: string, body?: object) => {
    await guard(callAwake(`/team/${path}`, { method, body }));
    await reload();
  };

  return (
    <>
      <title>Team · AI Support Agent</title>
      <h1>Team</h1>
      <p className="lead">
        Let others answer your customers. Everybody gets their own login, and sees only what the
        role allows.
      </p>
      <InviteForm
        onInvite={async (input) => {
          const invitation = await guard(
            callAwake<NewInvitation>('/team/invitations', { method: 'POST', body: input }),
          );
          setFresh(invitation);
          await reload();
        }}
      />
      {fresh && <InvitationLink key={fresh.id} invitation={fresh} />}
      <LoadState loading={loading} problem={problem} onRetry={reload} />
      {data && (
        <ul className="team">
          {data.members.map(({ id, name, email, role }) => (
            <li key={id} data-role={role}>
              <span className="avatar" aria-hidden="true">
                {[...(name ?? email)][0]?.toUpperCase()}
              </span>
              <div>
                <strong>{name ?? 'You'}</strong>
                <p>{email}</p>
                {role === 'owner' ? (
                  <p className="state">{ROLE_NAMES.owner}</p>
                ) : (
                  <Member
                    name={name ?? email}
                    role={role}
                    onRole={(next) => change('PATCH', `members/${id}`, { role: next })}
                    onRemove={() => change('DELETE', `members/${id}`)}
                  />
                )}
              </div>
            </li>
          ))}
          {data.invitations.map(({ id, name, role, expiresAt }) => (
            <li key={id} data-role="invited">
              <span className="avatar" aria-hidden="true">
                {[...name][0]?.toUpperCase()}
              </span>
              <div>
                <strong>{name}</strong>
                <p>
                  Invited as {ROLE_NAMES[role]}. The link works until{' '}
                  {day.format(new Date(expiresAt))}.
                </p>
                <ConfirmButton
                  label={`Cancel the invitation of ${name}`}
                  question="The link stops working at once."
                  confirm="Cancel it"
                  onConfirm={async () => {
                    await change('DELETE', `invitations/${id}`);
                    if (fresh?.id === id) setFresh(null);
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function InviteForm({ onInvite }: { onInvite: (input: InviteInput) => Promise<void> }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState<MemberRole>('staff');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<unknown>(null);
  const fields = problem instanceof ApiError ? problem.fields : {};

  async function invite() {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await onInvite({ name, role });
      setName('');
    } catch (error) {
      setProblem(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="panel"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void invite();
      }}
    >
      <h2>Invite a person</h2>
      <Field
        label="Name"
        value={name}
        maxLength={60}
        autoComplete="off"
        error={fields.name}
        onChange={(event) => setName(event.target.value)}
      />
      <fieldset className="roles">
        <legend>Role</legend>
        {ROLES.map((value) => (
          <label key={value}>
            <input
              type="radio"
              name="role"
              value={value}
              checked={role === value}
              onChange={() => setRole(value)}
            />
            <span>
              <strong>{ROLE_NAMES[value]}</strong>
              <small>{ROLE_RIGHTS[value]}</small>
            </span>
          </label>
        ))}
      </fieldset>
      {problem !== null && !fields.name && (
        <p role="alert" className="problem">
          {errorMessage(problem)}
        </p>
      )}
      <button type="submit" className="primary" aria-disabled={busy}>
        {busy ? 'Making the link…' : 'Make an invitation link'}
      </button>
    </form>
  );
}

function InvitationLink({ invitation }: { invitation: NewInvitation }) {
  const [copied, setCopied] = useState(false);
  const link = linkFor(invitation);
  const text = `Join our team in AI Support Agent: ${link}`;

  return (
    <section className="panel ticket-link" aria-label={`Link for ${invitation.name}`}>
      <h2>Give this link to {invitation.name}</h2>
      <p role="status">
        It works once, for 7 days, and is shown only now. Whoever has it can join, so send it only
        to {invitation.name}.
      </p>
      <pre className="snippet">{link}</pre>
      <p className="actions">
        <button
          type="button"
          className="primary"
          onClick={() =>
            void navigator.clipboard.writeText(link).then(
              () => setCopied(true),
              () => setCopied(false),
            )
          }
        >
          {copied ? 'Copied' : 'Copy the link'}
        </button>
        <a
          className="button"
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noreferrer"
        >
          Send with WhatsApp
        </a>
      </p>
    </section>
  );
}

type MemberProps = {
  name: string;
  role: MemberRole;
  onRole: (role: MemberRole) => Promise<void>;
  onRemove: () => Promise<void>;
};

function Member({ name, role, onRole, onRemove }: MemberProps) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  function choose(next: MemberRole) {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    onRole(next)
      .catch((error: unknown) => setProblem(errorMessage(error)))
      .finally(() => setBusy(false));
  }

  return (
    <>
      <div className="member">
        <label className="visually-hidden" htmlFor={`role-${name}`}>
          Role of {name}
        </label>
        <select
          id={`role-${name}`}
          value={role}
          onChange={(event) => choose(event.target.value as MemberRole)}
        >
          {ROLES.map((value) => (
            <option key={value} value={value}>
              {ROLE_NAMES[value]}
            </option>
          ))}
        </select>
        <ConfirmButton
          label={`Remove ${name}`}
          question={`${name} is logged out at once and cannot come back without a new invitation.`}
          confirm="Remove"
          onConfirm={onRemove}
        />
      </div>
      {problem && (
        <p role="alert" className="problem">
          {problem}
        </p>
      )}
    </>
  );
}
