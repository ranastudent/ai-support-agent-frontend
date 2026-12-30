import type { Usage } from '../api/client';
import { useLoad } from '../auth/useLoad';
import { LoadState } from '../ui/LoadState';
import { DailyChart } from './DailyChart';
import './usage.css';

const number = new Intl.NumberFormat();

export function UsagePage() {
  const { data, problem, loading, reload } = useLoad<Usage>('/usage');
  return (
    <>
      <title>Usage · AI Support Agent</title>
      <h1>Usage</h1>
      <LoadState loading={loading} problem={problem} onRetry={reload} />
      {data && <Report usage={data} />}
    </>
  );
}

function Report({ usage: { today, days, replies } }: { usage: Usage }) {
  const left = Math.max(0, today.limit - today.answers);
  const total = replies.answered + replies.conversation + replies.handover;
  const tokens = days.reduce((sum, day) => sum + day.inputTokens + day.outputTokens, 0);
  return (
    <>
      <section className="panel" aria-labelledby="today-heading">
        <h2 id="today-heading">Today</h2>
        <p>
          {left > 0
            ? `${number.format(left)} of ${number.format(today.limit)} answers are left.`
            : 'All answers for today are used. The chat now offers customers to leave a ticket.'}{' '}
          The day ends at {resetTime()}.
        </p>
        <meter
          min={0}
          max={today.limit}
          value={today.answers}
          aria-label={`${today.answers} of ${today.limit} answers used today`}
        />
      </section>
      <section className="panel" aria-labelledby="days-heading">
        <h2 id="days-heading">Answers per day</h2>
        <DailyChart days={days} />
      </section>
      <section className="panel" aria-labelledby="replies-heading">
        <h2 id="replies-heading">What the agent did in 14 days</h2>
        <dl className="facts">
          <div>
            <dt>Answered from your documents or orders</dt>
            <dd>{share(replies.answered, total)}</dd>
          </div>
          <div>
            <dt>Greetings, questions back and forms</dt>
            <dd>{share(replies.conversation, total)}</dd>
          </div>
          <div>
            <dt>Passed to a person</dt>
            <dd>{share(replies.handover, total)}</dd>
          </div>
          <div>
            <dt>Typical time for a reply</dt>
            <dd>{replies.medianMs === null ? '-' : `${(replies.medianMs / 1000).toFixed(1)} s`}</dd>
          </div>
          <div>
            <dt>Tokens used, at no cost on the free plan</dt>
            <dd>{number.format(tokens)}</dd>
          </div>
        </dl>
      </section>
    </>
  );
}

function share(part: number, total: number): string {
  if (total === 0) return '0';
  return `${number.format(part)} (${Math.round((part / total) * 100)}%)`;
}

/** The API counts in UTC, so the visitor gets the end of its day in their own time. */
function resetTime(): string {
  const end = new Date();
  end.setUTCHours(24, 0, 0, 0);
  return new Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(end);
}
