import { useState } from 'react';
import { Link } from 'react-router';
import { errorMessage, type TicketList } from '../api/client';
import { callAwake } from '../auth/session';
import { useGuard } from '../auth/useGuard';
import { useLoad } from '../auth/useLoad';
import { formatTime } from '../conversations/labels';
import { LoadState } from '../ui/LoadState';

type Ticket = TicketList['tickets'][number];

const FILTERS = [
  ['open', 'Open'],
  ['closed', 'Closed'],
] as const;

export function TicketsPage() {
  const [filter, setFilter] = useState<Ticket['status']>('open');
  /** The last ticket of each page that was left behind. */
  const [pages, setPages] = useState<string[]>([]);
  const query = new URLSearchParams({ status: filter });
  const before = pages.at(-1);
  if (before) query.set('before', before);
  const { data, problem, loading, reload } = useLoad<TicketList>(`/tickets?${query}`);

  return (
    <>
      <title>Tickets · AI Support Agent</title>
      <h1>Tickets</h1>
      <p className="lead">Requests that customers sent to you, with a way to reach them.</p>
      <div className="filters" role="group" aria-label="Filter">
        {FILTERS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => {
              setFilter(value);
              setPages([]);
            }}
          >
            {label}
            {value === 'open' && !!data?.open && ` (${data.open})`}
          </button>
        ))}
        <button type="button" onClick={() => void reload()}>
          Refresh
        </button>
      </div>
      <LoadState loading={loading} problem={problem} onRetry={reload} />
      {data?.tickets.length === 0 && (
        <p>
          {filter === 'open'
            ? 'Nothing is waiting for you. A ticket appears here when a customer sends one in the chat.'
            : 'No ticket is closed yet.'}
        </p>
      )}
      <ul className="stubs">
        {data?.tickets.map((ticket) => (
          <TicketRow key={ticket.id} ticket={ticket} onChange={reload} />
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
              const last = data.tickets.at(-1);
              if (last) setPages([...pages, last.createdAt]);
            }}
          >
            Older
          </button>
        )}
      </div>
    </>
  );
}

function TicketRow({ ticket, onChange }: { ticket: Ticket; onChange: () => Promise<void> }) {
  const { id, reference, conversationId, message, contact, status, createdAt } = ticket;
  const guard = useGuard();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function change() {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      const body = { status: status === 'open' ? 'closed' : 'open' };
      await guard(callAwake(`/tickets/${id}`, { method: 'PATCH', body }));
      await onChange();
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="stub">
      <div className="stub-side">
        <strong>{reference}</strong>
        <time dateTime={createdAt}>{formatTime(createdAt)}</time>
      </div>
      <div className="stub-body">
        <p dir="auto">{message}</p>
        <p>
          <a href={contactLink(contact)}>{contact}</a>
        </p>
        {problem && (
          <p role="alert" className="problem">
            {problem}
          </p>
        )}
        <div className="actions">
          <button type="button" aria-disabled={busy} onClick={() => void change()}>
            {status === 'open' ? 'Mark as done' : 'Open again'}
          </button>
          <Link className="button" to={`/dashboard/conversations/${conversationId}`}>
            Read the chat
          </Link>
        </div>
      </div>
    </li>
  );
}

/** The API accepts only an email or a phone number here. */
function contactLink(contact: string): string {
  return contact.includes('@')
    ? `mailto:${encodeURIComponent(contact)}`
    : `tel:${contact.replace(/[^\p{Nd}+]/gu, '')}`;
}
