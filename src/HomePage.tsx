import { Link } from 'react-router';
import { useAuth } from './auth/auth-context';
import { StatusPanel } from './status/StatusPanel';

export function HomePage() {
  const { state } = useAuth();

  return (
    <main className="page">
      <title>AI Support Agent</title>
      <h1>AI Support Agent</h1>
      <p className="lead">
        A support agent for small businesses that answers from their own documents and shows its
        sources.
      </p>
      <p>
        This project is being built in public. You can create an account and upload documents.
        Answers are not ready yet.
      </p>
      <p className="actions">
        {state.phase === 'guest' ? (
          <>
            <Link className="button primary" to="/signup">
              Create an account
            </Link>
            <Link className="button" to="/login">
              Log in
            </Link>
          </>
        ) : (
          <Link className="button primary" to="/dashboard">
            Open the dashboard
          </Link>
        )}
      </p>
      <StatusPanel />
    </main>
  );
}
