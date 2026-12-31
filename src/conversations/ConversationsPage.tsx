import { useState } from 'react';
import { Link, useParams } from 'react-router';
import type { ConversationList } from '../api/client';
import { useLoad } from '../auth/useLoad';
import { LoadState } from '../ui/LoadState';
import { usePolling } from '../ui/usePolling';
import { Conversation } from './Conversation';
import { CHANNEL_LABELS, formatTime, STATUS_LABELS } from './labels';

const NEWS_EVERY_MS = 15_000;

const FILTERS = [
  [null, 'All'],
  ['needs_human', STATUS_LABELS.needs_human],
  ['open', STATUS_LABELS.open],
  ['closed', STATUS_LABELS.closed],
] as const;

export function ConversationsPage() {
  const { id } = useParams();
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>(null);
  /** The last conversation of each page that was left behind. */
  const [pages, setPages] = useState<string[]>([]);
  const query = new URLSearchParams();
  if (filter) query.set('status', filter);
  const before = pages.at(-1);
  if (before) query.set('before', before);
  const list = useLoad<ConversationList>(`/conversations?${query}`);
  const { data, problem, loading, reload, refresh } = list;
  usePolling(refresh, data && NEWS_EVERY_MS, data?.conversations[0]?.lastMessageAt);

  return (
    <>
      <title>Conversations · AI Support Agent</title>
      <h1>Conversations</h1>
      <div className="filters" role="group" aria-label="Filter">
        {FILTERS.map(([value, label]) => (
          <button
            key={label}
            type="button"
            aria-pressed={filter === value}
            onClick={() => {
              setFilter(value);
              setPages([]);
            }}
          >
            {label}
            {value === 'needs_human' && !!data?.needsHuman && ` (${data.needsHuman})`}
          </button>
        ))}
        <button type="button" onClick={() => void reload()}>
          Refresh
        </button>
      </div>
      <div className="inbox" data-open={id !== undefined}>
        <section className="conversation-list" aria-label="List">
          <LoadState loading={loading} problem={problem} onRetry={reload} />
          {data?.conversations.length === 0 && (
            <p>
              {filter
                ? 'No conversation has this status.'
                : 'No customer has written yet. Try your chat from the "Chat widget" page.'}
            </p>
          )}
          <ul>
            {data?.conversations.map((conversation) => (
              <li key={conversation.id}>
                <Link
                  className="conversation-link"
                  to={`/dashboard/conversations/${conversation.id}`}
                  aria-current={conversation.id === id ? 'true' : undefined}
                >
                  <time dateTime={conversation.lastMessageAt}>
                    {formatTime(conversation.lastMessageAt)}
                    {conversation.channel !== 'web' && `, ${CHANNEL_LABELS[conversation.channel]}`}
                  </time>
                  <span className="state" data-status={conversation.status}>
                    {STATUS_LABELS[conversation.status]}
                  </span>
                  <span className="preview" dir="auto">
                    {conversation.preview}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="actions">
            {pages.length > 0 && (
              <button type="button" onClick={() => setPages(pages.slice(0, -1))}>
                Newer
              </button>
            )}
            {data?.hasMore && (
              <button
                type="button"
                onClick={() => {
                  const last = data.conversations.at(-1);
                  if (last) setPages([...pages, last.lastMessageAt]);
                }}
              >
                Older
              </button>
            )}
          </div>
        </section>
        {id && <Conversation key={id} id={id} onChange={refresh} />}
      </div>
    </>
  );
}
