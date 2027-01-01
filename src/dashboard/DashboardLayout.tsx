import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { ROLE_NAMES, useMay } from '../auth/rights';
import { turnOffNotifications } from '../pwa/notifications';
import { useOnline } from '../pwa/useOnline';
import { ThemeSwitch } from '../theme/ThemeSwitch';
import { Icon } from '../ui/Icon';

/** What an owner reads every day. On a phone these are the tabs, and the rest is under More. */
const TABS = [
  { to: '/dashboard', name: 'Overview', icon: 'M3 9.5 10 3.5l7 6M5 8v8.5h10V8' },
  {
    to: '/dashboard/conversations',
    name: 'Conversations',
    icon: 'M3 4h14v9.5h-7L6 16.5v-3H3Z',
  },
  {
    to: '/dashboard/tickets',
    name: 'Tickets',
    icon: 'M2.5 5.5h15V8a2 2 0 0 0 0 4v2.5h-15V12a2 2 0 0 0 0-4Z',
  },
];

/** The rest, with the lowest role that may open each page. */
const MORE = [
  { to: '/dashboard/documents', name: 'Documents', role: 'manager' },
  { to: '/dashboard/teach', name: 'Teach', role: 'manager' },
  { to: '/dashboard/widget', name: 'Chat widget', role: 'manager' },
  { to: '/dashboard/channels', name: 'Channels', role: 'owner' },
  { to: '/dashboard/products', name: 'Products', role: 'manager' },
  { to: '/dashboard/orders', name: 'Orders', role: 'staff' },
  { to: '/dashboard/reports', name: 'Reports', role: 'manager' },
  { to: '/dashboard/usage', name: 'Usage', role: 'manager' },
  { to: '/dashboard/team', name: 'Team', role: 'owner' },
  { to: '/dashboard/account', name: 'Your data', role: 'owner' },
] as const;

export function DashboardLayout() {
  const { state, logOut } = useAuth();
  const [failed, setFailed] = useState(false);
  const online = useOnline();
  const may = useMay();
  const { pathname } = useLocation();
  // The menu closes when another page opens.
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null);
  const menuOpen = menuOpenOn === pathname;
  const closeMenu = () => setMenuOpenOn(null);
  if (state.phase !== 'loggedIn') return null;
  const { business, user } = state.account;

  return (
    <div className="dashboard">
      <header className="topbar">
        <div className="who">
          <strong>{business.name}</strong>
          <span>
            {user.role === 'owner' ? user.email : `${user.name}, ${ROLE_NAMES[user.role]}`}
          </span>
        </div>
        <ThemeSwitch />
        <nav
          aria-label="Dashboard"
          onKeyDown={({ key }) => {
            if (key === 'Escape') closeMenu();
          }}
        >
          {TABS.map(({ to, name, icon }) => (
            <NavLink key={to} to={to} end={to === '/dashboard'}>
              <Icon path={icon} />
              {name}
            </NavLink>
          ))}
          <button
            type="button"
            className="more"
            aria-expanded={menuOpen}
            aria-controls="more-pages"
            onClick={() => setMenuOpenOn(menuOpen ? null : pathname)}
          >
            <Icon path="M4 5.5h12M4 10h12M4 14.5h12" />
            More
          </button>
          <div id="more-pages" className="more-pages" data-open={menuOpen} onClick={closeMenu}>
            {MORE.filter(({ role }) => may(role)).map(({ to, name }) => (
              <NavLink key={to} to={to}>
                {name}
              </NavLink>
            ))}
            <Link to="/">Start page</Link>
          </div>
        </nav>
        <button
          type="button"
          onClick={() => {
            setFailed(false);
            // The next person on this device must not read about the customers.
            turnOffNotifications()
              .catch(() => {})
              .then(logOut)
              .catch(() => setFailed(true));
          }}
        >
          Log out
        </button>
      </header>
      <main className="page">
        {!online && (
          <p role="status" className="offline">
            You are offline. What you see may be out of date.
          </p>
        )}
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
