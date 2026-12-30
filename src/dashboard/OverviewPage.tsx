import { Link } from 'react-router';
import { ConnectGoogle } from './ConnectGoogle';

export function OverviewPage() {
  return (
    <>
      <title>Overview · AI Support Agent</title>
      <h1>Overview</h1>
      <ConnectGoogle />
      <section className="panel" aria-labelledby="next-heading">
        <h2 id="next-heading">Your account is ready</h2>
        <p>
          Add the files that the support agent will answer from. The answers themselves are the next
          feature.
        </p>
        <Link className="button primary" to="/dashboard/documents">
          Add documents
        </Link>
      </section>
    </>
  );
}
