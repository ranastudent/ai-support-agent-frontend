import { useState } from 'react';
import { errorMessage, type ConversationDetail } from '../api/client';
import { callAwake } from '../auth/session';
import { useGuard } from '../auth/useGuard';

const MAX_LENGTH = 1000;

type Props = {
  conversation: Pick<ConversationDetail, 'id' | 'channel' | 'agentPaused'>;
  /** Loads the conversation again. */
  onChange: () => Promise<unknown>;
};

/** Lets the owner write to the customer, and call the agent back afterwards. */
export function ReplyBox({ conversation, onChange }: Props) {
  const { id, channel, agentPaused } = conversation;
  const guard = useGuard();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function run(work: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await guard(work());
      await onChange();
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const send = () => {
    const message = text.trim();
    if (!message) return;
    void run(async () => {
      await callAwake(`/conversations/${id}/messages`, { method: 'POST', body: { text: message } });
      setText('');
    });
  };
  const callAgentBack = () =>
    run(() =>
      callAwake(`/conversations/${id}`, {
        method: 'PATCH',
        body: { agentPaused: false, status: 'open' },
      }),
    );

  return (
    <form
      className="reply"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <div className="field">
        <label htmlFor="reply">Your answer</label>
        <textarea
          id="reply"
          maxLength={MAX_LENGTH}
          aria-describedby="reply-hint"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
            event.preventDefault();
            send();
          }}
        />
        <p className="hint" id="reply-hint">
          {agentPaused
            ? 'The agent is quiet in this chat, because a person answers. It comes back after a day.'
            : 'After your answer, the agent is quiet in this chat, so you can talk to the customer.'}
          {channel === 'web' && ' The customer sees your answer when the chat is open.'}
        </p>
      </div>
      {problem && (
        <p role="alert" className="problem">
          {problem}
        </p>
      )}
      <p className="actions">
        <button type="submit" className="primary" aria-disabled={busy}>
          Send
        </button>
        {agentPaused && (
          <button type="button" aria-disabled={busy} onClick={() => void callAgentBack()}>
            Let the agent answer again
          </button>
        )}
      </p>
    </form>
  );
}
