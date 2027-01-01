import { Link } from 'react-router';
import { APK } from '../pwa/install';
import { TryChat } from '../try/TryChat';
import './about.css';

const CODE = [
  ['The website and the dashboard', 'https://github.com/ranastudent/ai-support-agent-frontend'],
  ['The API and the agent', 'https://github.com/ranastudent/ai-support-agent-backend'],
] as const;

/** What this project is, and where to get the Android app. */
export function AboutPage() {
  return (
    <main className="page about">
      <title>About · AI Support Agent</title>
      <h1>About</h1>
      <p className="lead">
        AI Support Agent answers the customers of a small shop. It reads the files of the shop,
        shows the line behind each answer, and calls a person when it is not sure.
      </p>

      <TryChat />

      <section className="apk" aria-labelledby="apk-heading">
        <img src="/icons/app-192.png" alt="" width="88" height="88" />
        <div>
          <h2 id="apk-heading">The Android app</h2>
          <p>The dashboard on your phone: chats, tickets and orders on the full screen.</p>
          <a className="button primary" href={APK} download>
            Download the APK
          </a>
          <p className="hint">1 MB, for Android 7 or newer.</p>
        </div>
      </section>

      <h2>How to install it</h2>
      <ol className="apk-steps">
        <li>Open this page on your phone and press the button above.</li>
        <li>Open the file. It is in your downloads.</li>
        <li>
          Android asks once if your browser may install apps, because the file does not come from
          the Play Store. Allow it, and press Install.
        </li>
      </ol>
      <p>
        On an iPhone or a computer you can install the website itself: choose “Install” or “Add to
        Home Screen” in the menu of the browser.
      </p>

      <h2>Why it is sometimes asleep</h2>
      <p>
        This project runs on the free version of Render. The server falls asleep after 15 minutes
        without visitors. The next visit wakes it, and that takes up to a minute.
      </p>

      <h2>The code</h2>
      <p>
        Built by Reduan, a full-stack developer from Bangladesh. The code is open, and the shops in
        the demo are invented.
      </p>
      <ul>
        {CODE.map(([name, address]) => (
          <li key={address}>
            <a href={address}>{name}</a>
          </li>
        ))}
      </ul>
      <p>
        <Link to="/privacy">Privacy policy</Link>
      </p>
    </main>
  );
}
