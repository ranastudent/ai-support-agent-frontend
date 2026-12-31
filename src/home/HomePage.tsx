import { Link } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { InstallApp } from '../pwa/InstallApp';
import { StatusPanel } from '../status/StatusPanel';
import { Demo } from './Demo';
import { Tour } from './Tour';
import './home.css';

export function HomePage() {
  const { state } = useAuth();
  const isGuest = state.phase === 'guest';

  return (
    <main className="home">
      <title>AI Support Agent</title>
      <header className="home-head">
        <span className="brand">
          <img src="/favicon.svg" alt="" width="32" height="32" />
          AI Support Agent
        </span>
        <Link to={isGuest ? '/login' : '/dashboard'}>{isGuest ? 'Log in' : 'Dashboard'}</Link>
      </header>
      <h1>
        Answers customers, and <mark>shows the proof</mark>
      </h1>
      <p className="lead">
        Upload your price list or shop policy. The chat on your website answers only from it, quotes
        the line it used, and calls you when it is not sure.
      </p>
      <p className="actions">
        <Link className="button primary" to={isGuest ? '/signup' : '/dashboard'}>
          {isGuest ? 'Create an account' : 'Open the dashboard'}
        </Link>
        <a className="button" href="/shop.html">
          Try it in the demo shop
        </a>
      </p>
      <InstallApp />
      <Demo />
      <Tour />
      <section className="home-steps" aria-labelledby="steps-heading">
        <h2 id="steps-heading">From a file to a chat in three steps</h2>
        <ol className="steps">
          <li>
            <h3>1. Upload your files</h3>
            <p>PDF, text, Markdown or CSV. The agent reads them within minutes.</p>
          </li>
          <li>
            <h3>2. Paste one line</h3>
            <p>Copy a script tag into your website. Choose the title and the color.</p>
          </li>
          <li>
            <h3>3. Read along</h3>
            <p>See every conversation with its sources, and answer the ones that need you.</p>
          </li>
        </ol>
      </section>
      <StatusPanel />
    </main>
  );
}
