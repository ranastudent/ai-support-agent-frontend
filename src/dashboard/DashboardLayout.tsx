import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/auth-context';

export function DashboardLayout() {
  const { state, logOut } = useAuth();
  const [failed, setFailed] = useState(false);
  if (state.phase !== 'loggedIn') return null;
  const { business, user } = state.account;

  return (
    <>
      <header className="topbar">
        <div className="who">
          <strong>{business.name}</strong>
          <span>{user.email}</span>
        </div>
        <nav aria-label="Dashboard">
          <NavLink to="/dashboard" end>
            Overview
          </NavLink>
          <NavLink to="/dashboard/documents">Documents</NavLink>
        </nav>
        <button
          type="button"
          onClick={() => {
            setFailed(false);
            logOut().catch(() => setFailed(true));
          }}
        >
          Log out
        </button>
      </header>
      {failed && (
        <p role="alert" className="problem notice">
          You are still logged in, because the server did not answer. Please try again.
        </p>
      )}
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}
