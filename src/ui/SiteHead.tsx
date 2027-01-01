import { Link, NavLink } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { ThemeSwitch } from '../theme/ThemeSwitch';
import './site-head.css';

/** The same head on every public page, so that no page is a dead end. */
export function SiteHead() {
  const { state } = useAuth();
  const isGuest = state.phase === 'guest';
  return (
    <header className="site-head">
      <Link to="/" className="brand">
        <img src="/favicon.svg" alt="" width="32" height="32" />
        AI Support Agent
      </Link>
      <ThemeSwitch />
      <nav aria-label="Site">
        <NavLink to="/" end>
          Home
        </NavLink>
        <NavLink to="/chat">Try the chat</NavLink>
        <a href="/shop.html">Demo shop</a>
        <NavLink to="/about">About</NavLink>
        <NavLink to={isGuest ? '/login' : '/dashboard'}>{isGuest ? 'Log in' : 'Dashboard'}</NavLink>
      </nav>
    </header>
  );
}
