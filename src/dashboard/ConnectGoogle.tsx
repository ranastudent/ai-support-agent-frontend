import { useState } from 'react';
import { useAuth } from '../auth/auth-context';
import { googleClientId } from '../auth/google';
import { GoogleButton } from '../auth/GoogleButton';

/** Lets the owner of a password account prove the email by connecting Google. */
export function ConnectGoogle() {
  const { state, linkGoogle } = useAuth();
  const [connected, setConnected] = useState(false);
  if (state.phase !== 'loggedIn') return null;
  const { email, hasGoogle, hasPassword } = state.account.user;

  if (connected) {
    return (
      <p role="status" className="panel">
        Google is connected and your email is verified.
      </p>
    );
  }
  if (!googleClientId() || hasGoogle || !hasPassword) return null;

  return (
    <section className="panel" aria-labelledby="google-heading">
      <h2 id="google-heading">Email not verified</h2>
      <p>
        Connect Google to verify <strong>{email}</strong>. Choose the Google account with this
        email. You can then log in with Google or with your password.
      </p>
      <GoogleButton
        onCredential={async (credential) => {
          await linkGoogle(credential);
          setConnected(true);
        }}
      />
    </section>
  );
}
