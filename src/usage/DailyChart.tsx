import type { Usage } from '../api/client';

const short = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const format = (date: string) => short.format(new Date(date));

/** One bar per day. Its number shows on hover and focus, and all numbers are in the table. */
export function DailyChart({ days }: { days: Usage['days'] }) {
  const highest = Math.max(...days.map(({ answers }) => answers));
  if (highest === 0) return <p>No answers in the last 14 days.</p>;
  return (
    <>
      <div className="bars" role="group" aria-label="Answers per day">
        {days.map(({ date, answers }, index) => (
          <button
            key={date}
            type="button"
            className="bar"
            aria-label={`${format(date)}: ${answers} answers`}
            data-tip={`${format(date)}: ${answers}`}
            data-edge={index < 2 ? 'start' : index > days.length - 3 ? 'end' : undefined}
          >
            <i
              style={{ height: `${(answers / highest) * 100}%`, animationDelay: `${index * 30}ms` }}
            />
          </button>
        ))}
      </div>
      <div className="bars-axis" aria-hidden="true">
        <span>{format(days[0]?.date ?? '')}</span>
        <span>{format(days.at(-1)?.date ?? '')}</span>
      </div>
      <details>
        <summary>Show the numbers</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Answers</th>
              <th scope="col">AI requests</th>
              <th scope="col">Tokens</th>
            </tr>
          </thead>
          <tbody>
            {days.toReversed().map((day) => (
              <tr key={day.date}>
                <th scope="row">{format(day.date)}</th>
                <td>{day.answers}</td>
                <td>{day.aiRequests}</td>
                <td>{(day.inputTokens + day.outputTokens).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
