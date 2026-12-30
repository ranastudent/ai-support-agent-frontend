import { useId, type ComponentProps } from 'react';

type Props = ComponentProps<'input'> & { label: string; hint?: string; error?: string };

export function Field({ label, hint, error, ...input }: Props) {
  const id = useId();
  const note = error ?? hint;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        {...input}
      />
      {note && (
        <p id={`${id}-note`} className={error ? 'problem' : 'hint'}>
          {note}
        </p>
      )}
    </div>
  );
}
