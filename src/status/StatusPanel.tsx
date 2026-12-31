import type { ReactNode } from 'react';
import { Waking } from '../ui/Waking';
import { useStatus, type StatusState } from './useStatus';

const SERVICE_LABELS = { ok: 'Working', down: 'Not reachable', disabled: 'Not in use yet' };

function message(state: StatusState): ReactNode {
  switch (state.phase) {
    case 'checking':
      return 'Checking the server…';
    case 'waking':
      return <Waking />;
    case 'unreachable':
      return 'The server did not answer. Please try again.';
    case 'done':
      return state.report.status === 'ok'
        ? 'Everything is working.'
        : 'The server is running, but something it needs is down.';
  }
}

export function StatusPanel() {
  const { state, retry } = useStatus();
  const finished = state.phase === 'done' || state.phase === 'unreachable';

  return (
    <section className="panel" aria-labelledby="status-heading">
      <h2 id="status-heading">System status</h2>
      <p role="status">{message(state)}</p>
      {state.phase === 'done' && (
        <dl>
          <div>
            <dt>API</dt>
            <dd data-state="ok">{SERVICE_LABELS.ok}</dd>
          </div>
          <div>
            <dt>Database</dt>
            <dd data-state={state.report.checks.database}>
              {SERVICE_LABELS[state.report.checks.database]}
            </dd>
          </div>
          <div>
            <dt>Redis</dt>
            <dd data-state={state.report.checks.redis}>
              {SERVICE_LABELS[state.report.checks.redis]}
            </dd>
          </div>
        </dl>
      )}
      {finished && (
        <button type="button" onClick={retry}>
          Check again
        </button>
      )}
    </section>
  );
}
