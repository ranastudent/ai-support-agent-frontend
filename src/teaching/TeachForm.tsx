import { useState } from 'react';
import { ApiError, errorMessage } from '../api/client';
import { Field } from '../ui/Field';

export type Lesson = { question: string; answer: string };

type Props = {
  start?: Lesson;
  onSave: (lesson: Lesson) => Promise<unknown>;
  onCancel?: () => void;
};

/** A question, and the answer that the agent will give from now on. */
export function TeachForm({ start = { question: '', answer: '' }, onSave, onCancel }: Props) {
  const [question, setQuestion] = useState(start.question);
  const [answer, setAnswer] = useState(start.answer);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<unknown>(null);
  const fields = problem instanceof ApiError ? problem.fields : {};

  async function save() {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await onSave({ question, answer });
      if (!onCancel) {
        setQuestion('');
        setAnswer('');
      }
    } catch (error) {
      setProblem(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      noValidate
      className="teach-form"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <Field
        label="Question"
        value={question}
        maxLength={300}
        error={fields.question}
        onChange={(event) => setQuestion(event.target.value)}
      />
      <Field
        multiline
        label="Answer"
        value={answer}
        maxLength={1500}
        // The owner has just pressed the button that opens this form.
        autoFocus={onCancel !== undefined}
        hint="Write full sentences. The agent quotes them to customers."
        error={fields.answer}
        onChange={(event) => setAnswer(event.target.value)}
      />
      {problem !== null && !fields.question && !fields.answer && (
        <p role="alert" className="problem">
          {errorMessage(problem)}
        </p>
      )}
      <p className="actions">
        <button type="submit" className="primary" aria-disabled={busy}>
          {busy ? 'Saving…' : 'Teach the agent'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </p>
    </form>
  );
}
