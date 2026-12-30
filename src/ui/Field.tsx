import { useId, type ComponentProps } from 'react';

type Note = { label: string; hint?: string; error?: string };
type Props = Note &
  (
    | ({ multiline?: false } & ComponentProps<'input'>)
    | ({ multiline: true } & ComponentProps<'textarea'>)
  );

export function Field({ label, hint, error, ...input }: Props) {
  const id = useId();
  const note = error ?? hint;
  const shared = {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': note ? `${id}-note` : undefined,
  };

  let control;
  if (input.multiline) {
    const { multiline: _, ...rest } = input;
    control = <textarea {...shared} {...rest} />;
  } else {
    const { multiline: _, ...rest } = input;
    control = <input {...shared} {...rest} />;
  }

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {control}
      {note && (
        <p id={`${id}-note`} className={error ? 'problem' : 'hint'}>
          {note}
        </p>
      )}
    </div>
  );
}
