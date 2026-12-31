import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { callApi, errorMessage, type InvitationInfo } from '../api/client';
import { wakeServer } from '../api/wake';
import { useAuth } from '../auth/auth-context';
import { AuthForm } from '../auth/AuthForm';
import { googleClientId } from '../auth/google';
import { GoogleButton } from '../auth/GoogleButton';
import { ROLE_NAMES, ROLE_RIGHTS } from '../auth/rights';
import { Field } from '../ui/Field';
import { useIsSlow } from '../ui/useIsSlow';
import { Waking } from '../ui/Waking';

type State =
  | { phase: 'loading' }
  | { phase: 'failed'; problem: string }
  | { phase: 'ready'; invitation: InvitationInfo };

/** Behind the link that an owner gives to a person. The token is after the #, so no log holds it. */
export function JoinPage() {
  const { state: login, join, joinWithGoogle, logOut } = useAuth();
  const token = useLocation().hash.slice(1);
  const [state, setState] = useState<State>({ phase: 'loading' });
  const [joined, setJoined] = useState(false);
  const slow = useIsSlow(state.phase === 'loading');

  useEffect(() => {
    let left = false;
    wakeServer()
      .then(() => callApi<InvitationInfo>('/auth/invitation', { method: 'POST', body: { token } }))
      .then(
        (invitation) => !left && setState({ phase: 'ready', invitation }),
        (error: unknown) => !left && setState({ phase: 'failed', problem: errorMessage(error) }),
      );
    return () => {
      left = true;
    };
  }, [token]);

  if (joined && login.phase === 'loggedIn') return <Navigate to="/dashboard" replace />;
  return (
    <main className="page narrow">
      <title>Join a team · AI Support Agent</title>
      {state.phase === 'loading' && <p role="status">{slow ? <Waking /> : 'Loading…'}</p>}
      {state.phase === 'failed' && (
        <>
          <h1>This link does not work</h1>
          <p role="alert">{state.problem}</p>
          <p>
            <Link to="/login">Log in</Link>
          </p>
        </>
      )}
      {state.phase === 'ready' && (
        <>
          <h1>Join {state.invitation.businessName}</h1>
          <p className="lead">
            Hello {state.invitation.name}! Your role is{' '}
            <strong>{ROLE_NAMES[state.invitation.role]}</strong>.{' '}
            {ROLE_RIGHTS[state.invitation.role]}
          </p>
          {login.phase === 'loggedIn' ? (
            <section className="panel">
              <p>
                This browser is logged in as {login.account.user.email}. Log out first, or open the
                link on the device of the new member.
              </p>
              <button type="button" onClick={() => void logOut()}>
                Log out
              </button>
            </section>
          ) : (
            <>
              {googleClientId() && (
                <>
                  <GoogleButton
                    onCredential={async (credential) => {
                      setJoined(true);
                      await joinWithGoogle({ token, credential });
                    }}
                  />
                  <p className="or">or</p>
                </>
              )}
              <AuthForm
                submitLabel="Join the team"
                busyLabel="Joining…"
                onSubmit={async ({ email = '', password = '' }) => {
                  setJoined(true);
                  await join({ token, email, password });
                }}
              >
                {(errors) => (
                  <>
                    <Field
                      label="Email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      error={errors.email}
                    />
                    <Field
                      label="Choose a password"
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      hint="At least 10 characters."
                      error={errors.password}
                    />
                  </>
                )}
              </AuthForm>
              <p>
                The owner sees your name, email and role. <Link to="/privacy">Privacy policy</Link>
              </p>
            </>
          )}
        </>
      )}
    </main>
  );
}
