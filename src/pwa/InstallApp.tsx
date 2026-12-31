import { needsShareMenu, useInstallOffer } from './install';
import './pwa.css';

/** Offers to put the dashboard on the phone. Shows nothing when it is already there. */
export function InstallApp() {
  const install = useInstallOffer();
  if (!install && !needsShareMenu()) return null;

  return (
    <section className="install" aria-labelledby="install-heading">
      <img src="/icons/app-192.png" alt="" width="64" height="64" />
      <div>
        <h2 id="install-heading">Keep it on your phone</h2>
        <p>
          {install
            ? 'Read chats and tickets with one tap, on the full screen.'
            : 'In Safari, press Share, then "Add to Home Screen".'}
        </p>
      </div>
      {install && (
        <button type="button" className="primary" onClick={() => void install()}>
          Install the app
        </button>
      )}
    </section>
  );
}
