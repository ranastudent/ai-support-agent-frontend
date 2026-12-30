import { useState } from 'react';
import { errorMessage, type ChannelInfo } from '../api/client';
import { callAwake } from '../auth/session';
import { useGuard } from '../auth/useGuard';

type Props = { info: ChannelInfo; onChanged: () => Promise<void> };

export function ConnectedChannel({ info, onChanged }: Props) {
  const { id, channel, name, inviteLink, webhook } = info;
  const guard = useGuard();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function disconnect() {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await guard(callAwake(`/channels/${id}`, { method: 'DELETE' }));
      await onChanged();
    } catch (error) {
      setProblem(errorMessage(error));
      setBusy(false);
    }
  }

  return (
    <li className="stub">
      <div className="stub-side">
        <strong>{channel === 'telegram' ? 'Telegram' : 'Messenger'}</strong>
        <span className="state">Connected</span>
      </div>
      <div className="stub-body">
        <h2>{channel === 'telegram' ? `@${name}` : name}</h2>
        {inviteLink && (
          <>
            <p>
              The bot answers people who open it with this link. Open it yourself first, then press
              Start in Telegram.
            </p>
            <pre className="snippet">{inviteLink}</pre>
          </>
        )}
        {webhook && (
          <>
            <p>
              One step is left at Meta: open your app, then Messenger settings, and add these two
              under Webhooks. Subscribe to the field <code>messages</code>.
            </p>
            <p className="hint">Callback URL</p>
            <pre className="snippet">{webhook.url}</pre>
            <p className="hint">Verify token</p>
            <pre className="snippet">{webhook.verifyToken}</pre>
          </>
        )}
        <div className="actions">
          {inviteLink && (
            <a className="button primary" href={inviteLink} target="_blank" rel="noreferrer">
              Open in Telegram
            </a>
          )}
          {asking ? (
            <>
              <button type="button" aria-disabled={busy} onClick={() => void disconnect()}>
                Yes, disconnect
              </button>
              <button type="button" onClick={() => setAsking(false)}>
                Keep it
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setAsking(true)}>
              Disconnect
            </button>
          )}
        </div>
        {asking && <p>The keys are deleted here. The conversations stay.</p>}
        {problem && (
          <p role="alert" className="problem">
            {problem}
          </p>
        )}
      </div>
    </li>
  );
}
