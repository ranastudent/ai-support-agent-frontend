import { Navigate, Outlet } from 'react-router';
import { useIsSlow } from '../ui/useIsSlow';
import { Waking } from '../ui/Waking';
import type { Role } from '../api/client';
import { useAuth } from './auth-context';
import { useMay } from './rights';

/** Shows its pages only after login. */
export function LoggedInOnly() {
  const { state } = useAuth();
  if (state.phase === 'loggedIn') return <Outlet />;
  if (state.phase === 'guest') return <Navigate to={state.deleted ? '/' : '/login'} replace />;
  return <Restoring />;
}

/** For pages that the role of a team member does not include, when somebody types the address. */
export function RoleOnly({ role }: { role: Role }) {
  const may = useMay();
  if (may(role)) return <Outlet />;
  return (
    <>
      <h1>Not for your role</h1>
      <p>Ask the owner of the business when you need this page.</p>
    </>
  );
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
