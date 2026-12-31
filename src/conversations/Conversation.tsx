import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { errorMessage, type ConversationDetail } from '../api/client';
import { useMay } from '../auth/rights';
import { callAsUser, callAwake } from '../auth/session';
import { useGuard } from '../auth/useGuard';
import { useLoad } from '../auth/useLoad';
import { Bubble } from '../chat/Bubble';
import { PictureView } from '../chat/PictureView';
import { VoicePlayer } from '../chat/VoicePlayer';
import '../chat/chat.css';
import { ConfirmButton } from '../ui/ConfirmButton';
import { LoadState } from '../ui/LoadState';
import { Stars } from '../ui/Stars';
import { usePolling } from '../ui/usePolling';
import { describeWork, formatTime, REASON_LABELS, STATUS_LABELS } from './labels';
import { ReplyBox } from './ReplyBox';

const NEWS_EVERY_MS = 5_000;

export function Conversation({ id, onChange }: { id: string; onChange: () => Promise<void> }) {
  const guard = useGuard();
  const navigate = useNavigate();
  const may = useMay();
  const conversation = useLoad<ConversationDetail>(`/conversations/${id}`);
  const { data, problem, loading, reload, refresh } = conversation;
  usePolling(refresh, data && NEWS_EVERY_MS, data?.messages.length);
  const [busy, setBusy] = useState(false);
  const [changeProblem, setChangeProblem] = useState<string | null>(null);

  async function change(status: 'open' | 'closed') {
    if (busy) return;
    setBusy(true);
    setChangeProblem(null);
    try {
      await guard(callAwake(`/conversations/${id}`, { method: 'PATCH', body: { status } }));
      await Promise.all([reload(), onChange()]);
    } catch (error) {
      setChangeProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel" aria-label="Conversation">
      <Link className="back" to="/dashboard/conversations">
        Back to the list
      </Link>
      <LoadState loading={loading} problem={problem} onRetry={reload} />
      {data && (
        <>
          <div className="thread-head">
            <span>
              <span className="state" data-status={data.status}>
                {STATUS_LABELS[data.status]}
              </span>{' '}
              Started {formatTime(data.createdAt)}
            </span>
            <button
              type="button"
              aria-disabled={busy}
              onClick={() => void change(data.status === 'closed' ? 'open' : 'closed')}
            >
              {data.status === 'closed' ? 'Open again' : 'Mark as done'}
            </button>
          </div>
          {data.rating !== null && (
            <p className="rated" dir="auto">
              <Stars count={data.rating} /> {data.ratingComment}
            </p>
          )}
          {changeProblem && (
            <p role="alert" className="problem">
              {changeProblem}
            </p>
          )}
          <div className="chat">
            <ul className="messages">
              {data.messages.map((message) => (
                <Bubble
                  key={message.id}
                  message={message}
                  player={
                    message.picture ? (
                      <PictureView
                        alt="Sent by the customer"
                        load={() =>
                          guard(
                            callAsUser<Blob>(`/conversations/${id}/messages/${message.id}/picture`),
                          )
                        }
                      />
                    ) : (
                      message.voice && (
                        <VoicePlayer
                          load={() =>
                            guard(
                              callAsUser<Blob>(`/conversations/${id}/messages/${message.id}/voice`),
                            )
                          }
                        />
                      )
                    )
                  }
                >
                  {message.handoverReason && (
                    <small className="reason">{REASON_LABELS[message.handoverReason]}</small>
                  )}
                  {message.model && (
                    <small className="reason">
                      {describeWork(message.tools, message.model, message.latencyMs)}
                    </small>
                  )}
                </Bubble>
              ))}
            </ul>
          </div>
          <ReplyBox conversation={data} onChange={() => Promise.all([refresh(), onChange()])} />
          {may('manager') && (
            <ConfirmButton
              label="Delete this conversation"
              question="The messages, recordings, pictures and tickets of this conversation are deleted for good. Orders stay."
              confirm="Delete"
              onConfirm={async () => {
                await guard(callAwake(`/conversations/${id}`, { method: 'DELETE' }));
                await navigate('/dashboard/conversations');
                await onChange();
              }}
            />
          )}
        </>
      )}
    </section>
  );
}
