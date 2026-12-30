import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/auth-context';

export function DashboardLayout() {
  const { state, logOut } = useAuth();
  const [failed, setFailed] = useState(false);
  if (state.phase !== 'loggedIn') return null;
  const { business, user } = state.account;

  return (
    <div className="dashboard">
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
          <NavLink to="/dashboard/widget">Chat widget</NavLink>
          <NavLink to="/dashboard/conversations">Conversations</NavLink>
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
      <main className="page">
        {failed && (
          <p role="alert" className="problem">
            You are still logged in, because the server did not answer. Please try again.
          </p>
        )}
        <Outlet />
      </main>
    </div>
  );
}
