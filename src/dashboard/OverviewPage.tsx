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
          Uploading documents is the next feature. When it is ready, the support agent will answer
          from the files you add here.
        </p>
      </section>
    </>
  );
}
