import { Navigate, Outlet } from 'react-router';
import { useIsSlow } from '../ui/useIsSlow';
import { Waking } from '../ui/Waking';
import { useAuth } from './auth-context';

/** Shows its pages only after login. */
export function LoggedInOnly() {
  const { state } = useAuth();
  if (state.phase === 'loggedIn') return <Outlet />;
  if (state.phase === 'guest') return <Navigate to={state.deleted ? '/' : '/login'} replace />;
  return <Restoring />;
}

/** Sends a visitor who is already logged in to the dashboard. */
export function GuestOnly() {
  const { state } = useAuth();
  if (state.phase === 'guest') return <Outlet />;
  if (state.phase === 'loggedIn') return <Navigate to="/dashboard" replace />;
  return <Restoring />;
}

function Restoring() {
  const { state, restore } = useAuth();
  const slow = useIsSlow(state.phase === 'restoring');

  return (
    <main className="page">
      <p role="status">
        {state.phase === 'unreachable' ? (
          'The server did not answer.'
        ) : slow ? (
          <Waking />
        ) : (
          'Loading…'
        )}
      </p>
      {state.phase === 'unreachable' && (
        <button type="button" onClick={restore}>
          Try again
        </button>
      )}
    </main>
  );
}
