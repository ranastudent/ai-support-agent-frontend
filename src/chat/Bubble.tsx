import type { ReactNode } from 'react';
import type { ChatMessage } from '../api/client';

type Props = {
  message: Pick<ChatMessage, 'role' | 'text' | 'outcome' | 'sources'>;
  /** What the customer said or showed. The text below it is what the AI understood. */
  player?: ReactNode;
  /** Shown below the text, such as a way to send again. */
  children?: ReactNode;
};

const WRITERS = {
  customer: 'Customer',
  agent: 'Assistant',
  team: 'A person from the team',
} as const satisfies Record<ChatMessage['role'], string>;

/** One message. Below an answer stand the quotes that prove it. */
export function Bubble({ message, player, children }: Props) {
  const { role, text, outcome, sources } = message;
  return (
    <li className="bubble" data-role={role} data-outcome={outcome ?? undefined}>
      <span className="visually-hidden">{WRITERS[role]}: </span>
      {role === 'team' && (
        <small className="writer" aria-hidden="true">
          {WRITERS.team}
        </small>
      )}
      {player}
      {text && <p dir="auto">{text}</p>}
      {sources.map(({ document, page, quote }, index) => (
        <details className="source" key={index}>
          <summary>
            {document}
            {page !== null && `, page ${page}`}
          </summary>
          <blockquote dir="auto">
            <mark>{quote}</mark>
          </blockquote>
        </details>
      ))}
      {children}
    </li>
  );
}

export function Typing() {
  return (
    <li className="bubble typing">
      <span className="visually-hidden">The assistant is writing</span>
      <i />
      <i />
      <i />
    </li>
  );
}
