import { Link } from 'react-router';
import { useAuth } from '../auth/auth-context';
import { APK } from '../pwa/install';
import { InstallApp } from '../pwa/InstallApp';
import { StatusPanel } from '../status/StatusPanel';
import { TryChat } from '../try/TryChat';
import { Demo } from './Demo';
import { Tour } from './Tour';
import { ShopScene } from './ShopScene';
import './home.css';
import './scene.css';

export function HomePage() {
  const { state } = useAuth();
  const isGuest = state.phase === 'guest';

  return (
    <main className="home">
      <title>AI Support Agent</title>
      {state.phase === 'guest' && state.deleted && (
        <p role="status" className="panel">
          Your business and everything that belonged to it is deleted.
        </p>
      )}
      <div className="hero">
        <div>
          <h1>
            Answers customers, and <mark>shows the proof</mark>
          </h1>
          <p className="lead">
            Upload your price list or shop policy. The chat on your website answers only from it,
            quotes the line it used, and calls you when it is not sure.
          </p>
          <p className="actions">
            <a className="button primary" href="#try">
              Chat with it now
            </a>
            <Link className="button" to={isGuest ? '/signup' : '/dashboard'}>
              {isGuest ? 'Create an account' : 'Open the dashboard'}
            </Link>
          </p>
        </div>
        <ShopScene />
      </div>
      <TryChat />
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
      <section className="home-steps" aria-labelledby="app-heading">
        <h2 id="app-heading">The dashboard as an app</h2>
        <p>
          In Chrome or Edge, open the menu and choose to install this site. On Android you can also{' '}
          <a href={APK} download>
            download the APK
          </a>{' '}
          (1 MB). The app tells you when a customer needs a person.
        </p>
      </section>
      <StatusPanel />
      <footer className="home-foot">
        <Link to="/about">About and Android app</Link> · <Link to="/privacy">Privacy policy</Link>
      </footer>
    </main>
  );
}
