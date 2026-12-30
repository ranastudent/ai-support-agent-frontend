import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth/auth-context';

export function DashboardLayout() {
  const { state, logOut } = useAuth();
  const [failed, setFailed] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  // On a phone the links scroll sideways. The current one must be visible.
  useEffect(() => {
    const current = nav.current?.querySelector('[aria-current]');
    current?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }, [pathname]);
  if (state.phase !== 'loggedIn') return null;
  const { business, user } = state.account;

  return (
    <div className="dashboard">
      <header className="topbar">
        <div className="who">
          <strong>{business.name}</strong>
          <span>{user.email}</span>
        </div>
        <nav aria-label="Dashboard" ref={nav}>
          <NavLink to="/dashboard" end>
            Overview
          </NavLink>
          <NavLink to="/dashboard/documents">Documents</NavLink>
          <NavLink to="/dashboard/widget">Chat widget</NavLink>
          <NavLink to="/dashboard/channels">Channels</NavLink>
          <NavLink to="/dashboard/conversations">Conversations</NavLink>
          <NavLink to="/dashboard/tickets">Tickets</NavLink>
          <NavLink to="/dashboard/orders">Orders</NavLink>
          <NavLink to="/dashboard/usage">Usage</NavLink>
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
