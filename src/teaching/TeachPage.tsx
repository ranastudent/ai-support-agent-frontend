import { useState } from 'react';
import { Link } from 'react-router';
import { errorMessage, type Teaching } from '../api/client';
import { callAwake } from '../auth/session';
import { useGuard } from '../auth/useGuard';
import { useLoad } from '../auth/useLoad';
import { formatTime } from '../conversations/labels';
import { STATUS_LABELS } from '../documents/documents';
import { LoadState } from '../ui/LoadState';
import { usePolling } from '../ui/usePolling';
import { TeachForm, type Lesson } from './TeachForm';
import './teaching.css';

type Unanswered = Teaching['unanswered'][number];
type Taught = Teaching['answers'][number];

export function TeachPage() {
  const guard = useGuard();
  const { data, problem, loading, reload, refresh } = useLoad<Teaching>('/teaching');
  const learning = data?.answers.some(
    ({ status }) => status === 'pending' || status === 'processing',
  );
  usePolling(refresh, learning ? 4_000 : null, data);

  /** Saves a change, and shows the new state of the page. */
  const change = async (method: 'POST' | 'PUT' | 'DELETE', path: string, body?: object) => {
    await guard(callAwake(`/teaching/${path}`, { method, body }));
    await reload();
  };

  return (
    <>
      <title>Teach the agent · AI Support Agent</title>
      <h1>Teach the agent</h1>
      <p className="lead">
        Customers asked these questions, and the agent did not know the answer. Answer once, and the
        agent tells the next customer.
      </p>
      <LoadState loading={loading} problem={problem} onRetry={reload} />
      {data && (
        <>
          {data.unanswered.length === 0 && (
            <p className="all-known">
              No question is open. New ones appear here when the agent does not know something.
            </p>
          )}
          <ul className="stubs">
            {data.unanswered.map((asked) => (
              <Question
                key={asked.id}
                asked={asked}
                onTeach={(lesson) =>
                  change('POST', 'answers', { ...lesson, unansweredId: asked.id })
                }
                onDismiss={() => change('DELETE', `questions/${asked.id}`)}
              />
            ))}
          </ul>

          <section className="panel" aria-labelledby="own-heading">
            <h2 id="own-heading">Teach something else</h2>
            <TeachForm onSave={(lesson) => change('POST', 'answers', lesson)} />
          </section>

          <h2 className="taught-heading">What you taught</h2>
          {data.answers.length === 0 && <p>Nothing yet.</p>}
          <ul className="stubs">
            {data.answers.map((taught) => (
              <Answer
                key={taught.id}
                taught={taught}
                onChange={(lesson) => change('PUT', `answers/${taught.id}`, lesson)}
                onDelete={() => change('DELETE', `answers/${taught.id}`)}
              />
            ))}
          </ul>
        </>
      )}
    </>
  );
}

type QuestionProps = {
  asked: Unanswered;
  onTeach: (lesson: Lesson) => Promise<void>;
  onDismiss: () => Promise<void>;
};

function Question({ asked, onTeach, onDismiss }: QuestionProps) {
  const { question, times, conversationId, askedAt } = asked;
  const [answering, setAnswering] = useState(false);
  const { busy, problem, run } = useAction();

  return (
    <li className="stub">
      <div className="stub-side">
        <strong>{times === 1 ? 'Asked once' : `Asked ${times} times`}</strong>
        <time dateTime={askedAt}>{formatTime(askedAt)}</time>
      </div>
      <div className="stub-body">
        <p className="asked" dir="auto">
          {question}
        </p>
        {answering ? (
          <TeachForm
            start={{ question: [...question].slice(0, 300).join(''), answer: '' }}
            onSave={onTeach}
            onCancel={() => setAnswering(false)}
          />
        ) : (
          <div className="actions">
            <button type="button" className="primary" onClick={() => setAnswering(true)}>
              Answer
            </button>
            <button type="button" aria-disabled={busy} onClick={() => run(onDismiss)}>
              Not needed
            </button>
            <Link className="button" to={`/dashboard/conversations/${conversationId}`}>
              Read the chat
            </Link>
          </div>
        )}
        {problem}
      </div>
    </li>
  );
}

type AnswerProps = {
  taught: Taught;
  onChange: (lesson: Lesson) => Promise<void>;
  onDelete: () => Promise<void>;
};

function Answer({ taught, onChange, onDelete }: AnswerProps) {
  const { question, answer, status, error } = taught;
  const [mode, setMode] = useState<'read' | 'edit' | 'delete'>('read');
  const { busy, problem, run } = useAction();

  return (
    <li className="stub">
      <div className="stub-side">
        <span className="state" data-status={status}>
          {STATUS_LABELS[status]}
        </span>
      </div>
      <div className="stub-body">
        {mode === 'edit' ? (
          <TeachForm
            start={{ question, answer }}
            onSave={onChange}
            onCancel={() => setMode('read')}
          />
        ) : (
          <>
            <p className="asked" dir="auto">
              {question}
            </p>
            <p className="taught" dir="auto">
              {answer}
            </p>
            {error && <p className={status === 'failed' ? 'problem' : 'hint'}>{error}</p>}
            {mode === 'delete' ? (
              <div className="actions">
                <button type="button" autoFocus onClick={() => setMode('read')}>
                  Keep it
                </button>
                <button type="button" aria-disabled={busy} onClick={() => run(onDelete)}>
                  Yes, delete it
                </button>
              </div>
            ) : (
              <div className="actions">
                <button
                  type="button"
                  aria-label={`Edit the answer to ${question}`}
                  onClick={() => setMode('edit')}
                >
                  Edit
                </button>
                <button
                  type="button"
                  aria-label={`Delete the answer to ${question}`}
                  onClick={() => setMode('delete')}
                >
                  Delete
                </button>
              </div>
            )}
          </>
        )}
        {problem}
      </div>
    </li>
  );
}

/** Runs one thing at a time, and says when it did not work. */
function useAction() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const run = (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    work()
      .catch((error: unknown) => setProblem(errorMessage(error)))
      .finally(() => setBusy(false));
  };
  return {
    busy,
    run,
    problem: problem && (
      <p role="alert" className="problem">
        {problem}
      </p>
    ),
  };
}
