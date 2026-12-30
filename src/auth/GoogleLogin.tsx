import { useState, type ReactNode } from 'react';
import { ApiError } from '../api/client';
import { Field } from '../ui/Field';
import { useAuth } from './auth-context';
import { AuthForm } from './AuthForm';
import { googleClientId } from './google';
import { GoogleButton } from './GoogleButton';

const hasCode = (error: unknown, code: string) => error instanceof ApiError && error.code === code;

/** Adds login with Google above a form. A new visitor is asked for the business name next. */
export function GoogleLogin({ children }: { children: ReactNode }) {
  const { logInWithGoogle } = useAuth();
  const [newCredential, setNewCredential] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  if (!googleClientId()) return children;

  async function logIn(credential: string) {
    try {
      await logInWithGoogle({ credential });
    } catch (error) {
      if (!hasCode(error, 'google_account_new')) throw error;
      setNewCredential(credential);
    }
  }

  async function createAccount(credential: string, businessName: string) {
    try {
      await logInWithGoogle({ credential, businessName });
    } catch (error) {
      // Google's answer is valid for about an hour.
      if (!hasCode(error, 'google_login_invalid')) throw error;
      setProblem('That took too long. Please press the Google button again.');
      setNewCredential(null);
    }
  }

  if (newCredential) {
    return (
      <>
        <h2>One last step</h2>
        <p>This Google account is new here. What is the name of your business?</p>
        <AuthForm
          submitLabel="Create account"
          busyLabel="Creating account…"
          onSubmit={({ businessName = '' }) => createAccount(newCredential, businessName)}
        >
          {(errors) => (
            <Field
              label="Business name"
              name="businessName"
              autoComplete="organization"
              autoFocus
              error={errors.businessName}
            />
          )}
        </AuthForm>
        <button
          type="button"
          onClick={() => {
            setProblem(null);
            setNewCredential(null);
          }}
        >
          Go back
        </button>
      </>
    );
  }

  return (
    <>
      <GoogleButton onCredential={logIn} problem={problem} />
      <p className="or">or</p>
      {children}
    </>
  );
}
