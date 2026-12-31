import { useId, useState } from 'react';
import { errorMessage } from '../api/client';

type Props = {
  /** Null until the customer chooses. */
  stars: number | null;
  onRate: (stars: number, comment?: string) => Promise<void>;
};

const NAMES = ['Bad', 'Not good', 'Okay', 'Good', 'Great'];

/** Five stars below the chat. After a poor rating, the customer can say why. */
export function Rating({ stars, onRate }: Props) {
  const name = useId();
  const [comment, setComment] = useState('');
  const [thanked, setThanked] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const rate = (value: number, text?: string) => {
    setProblem(null);
    onRate(value, text).then(
      () => setThanked(text !== undefined || value > 3),
      (error: unknown) => setProblem(errorMessage(error)),
    );
  };

  return (
    <li className="rating">
      <fieldset>
        <legend>{stars === null ? 'Did this help you?' : NAMES[stars - 1]}</legend>
        <div className="rating-stars">
          {NAMES.map((label, index) => {
            const value = index + 1;
            return (
              <label key={label} data-on={stars !== null && value <= stars}>
                <input
                  type="radio"
                  className="visually-hidden"
                  name={name}
                  checked={stars === value}
                  onChange={() => rate(value)}
                />
                <span className="visually-hidden">
                  {value} of 5, {label}
                </span>
                <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
                  <path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.5 1.2 6.4-5.7-3.1-5.7 3.1 1.2-6.4-4.7-4.5 6.4-.8Z" />
                </svg>
              </label>
            );
          })}
        </div>
      </fieldset>
      {stars !== null && stars <= 3 && !thanked && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (comment.trim()) rate(stars, comment.trim());
          }}
        >
          <label htmlFor={`${name}-comment`}>What went wrong?</label>
          <textarea
            id={`${name}-comment`}
            rows={2}
            maxLength={500}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
          <button type="submit">Tell the shop</button>
        </form>
      )}
      <p role="status">{thanked && 'Thank you! The shop sees your rating.'}</p>
      {problem && (
        <p role="alert" className="problem">
          {problem}
        </p>
      )}
    </li>
  );
}
