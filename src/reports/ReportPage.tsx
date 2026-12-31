import { Link } from 'react-router';
import type { Report } from '../api/client';
import { useLoad } from '../auth/useLoad';
import { CHANNEL_LABELS, formatTime } from '../conversations/labels';
import { LoadState } from '../ui/LoadState';
import { Stars } from '../ui/Stars';
import './reports.css';

const number = new Intl.NumberFormat();
const oneDigit = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const hourName = (hour: number) =>
  new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).format(new Date(2026, 0, 1, hour));

export function ReportPage() {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  const { data, problem, loading, reload } = useLoad<Report>(
    `/report?${new URLSearchParams({ timeZone })}`,
  );
  return (
    <>
      <title>Reports · AI Support Agent</title>
      <h1>Reports</h1>
      <p className="lead">The last 30 days, next to the 30 days before.</p>
      <LoadState loading={loading} problem={problem} onRetry={reload} />
      {data && <Numbers report={data} />}
    </>
  );
}

function Numbers({ report }: { report: Report }) {
  const { current, previous, stars, hours, channels, poor } = report;
  const alone = (period: Report['current']) =>
    period.conversations === 0
      ? null
      : Math.round((period.withoutPerson / period.conversations) * 100);
  const [aloneNow, aloneBefore] = [alone(current), alone(previous)];

  return (
    <>
      <ul className="tiles">
        <Tile
          name="Chats"
          value={number.format(current.conversations)}
          before={number.format(previous.conversations)}
        />
        <Tile
          name="Handled without a person"
          value={aloneNow === null ? '-' : `${aloneNow}%`}
          before={aloneBefore === null ? null : `${aloneBefore}%`}
        />
        <Tile
          name={`Stars, from ${number.format(current.ratings)} ${current.ratings === 1 ? 'customer' : 'customers'}`}
          value={current.averageRating === null ? '-' : oneDigit.format(current.averageRating)}
          before={previous.averageRating === null ? null : oneDigit.format(previous.averageRating)}
        />
        <Tile
          name="Tickets"
          value={number.format(current.tickets)}
          before={number.format(previous.tickets)}
        />
      </ul>
      <div className="report-pair">
        <section className="panel" aria-labelledby="stars-heading">
          <h2 id="stars-heading">What customers think</h2>
          {current.ratings === 0 ? (
            <p>Nobody has rated a chat yet. Customers see five stars below an answer.</p>
          ) : (
            <StarRows counts={stars} />
          )}
        </section>
        <section className="panel" aria-labelledby="hours-heading">
          <h2 id="hours-heading">When customers write</h2>
          <Hours counts={hours} />
          {channels.length > 0 && (
            <dl className="facts">
              {channels.map(({ channel, conversations }) => (
                <div key={channel}>
                  <dt>{CHANNEL_LABELS[channel]}</dt>
                  <dd>
                    {number.format(conversations)} {conversations === 1 ? 'chat' : 'chats'}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      </div>
      {poor.length > 0 && (
        <section aria-labelledby="poor-heading">
          <h2 id="poor-heading">Chats to look at</h2>
          <ul className="stubs">
            {poor.map(({ conversationId, stars: given, comment, ratedAt }) => (
              <li className="stub" key={conversationId}>
                <div className="stub-side">
                  <Stars count={given} />
                  <time dateTime={ratedAt}>{formatTime(ratedAt)}</time>
                </div>
                <div className="stub-body">
                  <p dir="auto">{comment ?? 'The customer wrote no reason.'}</p>
                  <div className="actions">
                    <Link className="button" to={`/dashboard/conversations/${conversationId}`}>
                      Read the chat
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

type TileProps = {
  name: string;
  value: string;
  /** Null when there was nothing. */ before: string | null;
};

function Tile({ name, value, before }: TileProps) {
  return (
    <li>
      <span>{name}</span>
      <strong>{value}</strong>
      <small>{before === null ? 'Nothing before' : `${before} before`}</small>
    </li>
  );
}

function StarRows({ counts }: { counts: number[] }) {
  const highest = Math.max(...counts);
  return (
    <ul className="star-rows">
      {counts
        .map((count, index) => ({ count, stars: index + 1 }))
        .reverse()
        .map(({ count, stars }) => (
          <li key={stars}>
            <Stars count={stars} />
            <i style={{ width: `${(count / highest) * 100}%` }} />
            <b>{number.format(count)}</b>
          </li>
        ))}
    </ul>
  );
}

/** One bar for each hour. The number shows on hover and focus. */
function Hours({ counts }: { counts: number[] }) {
  const highest = Math.max(...counts);
  if (highest === 0) return <p>No messages yet.</p>;
  return (
    <>
      <div className="bars hours" role="group" aria-label="Messages in each hour of the day">
        {counts.map((count, hour) => (
          <button
            key={hour}
            type="button"
            className="bar"
            aria-label={`${hourName(hour)}: ${count} messages`}
            data-tip={`${hourName(hour)}: ${count}`}
            data-edge={hour < 5 ? 'start' : hour > 18 ? 'end' : undefined}
          >
            <i
              style={{ height: `${(count / highest) * 100}%`, animationDelay: `${hour * 15}ms` }}
            />
          </button>
        ))}
      </div>
      <div className="bars-axis" aria-hidden="true">
        {[0, 6, 12, 18].map((hour) => (
          <span key={hour}>{hourName(hour)}</span>
        ))}
        <span>{hourName(23)}</span>
      </div>
    </>
  );
}
