import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ApiError, errorMessage, type ChatMessage, type FormInput, type Shop } from '../api/client';
import { Field } from '../ui/Field';
import { OrderForm } from './OrderForm';

type Form = NonNullable<ChatMessage['form']>;

const TEXTS = {
  en: {
    orderNumber: 'Order number',
    message: 'What do you need?',
    contact: 'Email or phone number',
    order: 'Check the order',
    ticket: 'Send to the team',
    orderNote: 'Only the shop compares this. The AI does not see it.',
    ticketNote: 'Only the team of the shop sees this. The AI does not.',
  },
  bn: {
    orderNumber: 'অর্ডার নম্বর',
    message: 'আপনার কী দরকার?',
    contact: 'ইমেইল বা ফোন নম্বর',
    order: 'অর্ডার দেখুন',
    ticket: 'টিমের কাছে পাঠান',
    orderNote: 'শুধু দোকান এটা মিলিয়ে দেখে। AI এটা দেখে না।',
    ticketNote: 'শুধু দোকানের টিম এটা দেখে। AI দেখে না।',
  },
};

type Props = {
  form: Form;
  /** The language of the message above the form. */
  text: string;
  loadShop: () => Promise<Shop>;
  onSubmit: (input: FormInput) => Promise<void>;
};

/** Asks for something the AI must not see. The API reads it without a model. */
export function ChatForm({ form, text, loadShop, onSubmit }: Props) {
  const bengali = /\p{Script=Bengali}/u.test(text);
  return form.type === 'purchase' ? (
    <OrderForm chosen={form.value} bengali={bengali} loadShop={loadShop} onSubmit={onSubmit} />
  ) : (
    <ContactForm form={form} bengali={bengali} onSubmit={onSubmit} />
  );
}

type ContactProps = Pick<Props, 'form' | 'onSubmit'> & { bengali: boolean };

function ContactForm({ form, bengali, onSubmit }: ContactProps) {
  const texts = TEXTS[bengali ? 'bn' : 'en'];
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const button = useRef<HTMLButtonElement>(null);
  // A problem makes the form longer. The button must stay in view.
  useEffect(() => {
    if (problem) button.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [problem]);
  const isOrder = form.type === 'order';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const read = (name: string) => (data.get(name) as string | null) ?? '';
    const contact = read('contact');
    setBusy(true);
    setProblem(null);
    setFields({});
    try {
      await onSubmit(
        isOrder
          ? { type: 'order', body: { orderNumber: read('orderNumber'), contact } }
          : { type: 'ticket', body: { message: read('message'), contact } },
      );
    } catch (error) {
      const refused = error instanceof ApiError ? error.fields : {};
      setFields(refused);
      if (Object.keys(refused).length === 0) setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="chat-form" onSubmit={(event) => void submit(event)} noValidate>
      {isOrder ? (
        <Field
          label={texts.orderNumber}
          name="orderNumber"
          defaultValue={form.value ?? ''}
          maxLength={40}
          autoComplete="off"
          error={fields.orderNumber}
        />
      ) : (
        <Field
          multiline
          label={texts.message}
          name="message"
          defaultValue={form.value ?? ''}
          maxLength={1000}
          rows={2}
          error={fields.message}
        />
      )}
      <Field
        label={texts.contact}
        name="contact"
        maxLength={200}
        autoComplete="email"
        hint={isOrder ? texts.orderNote : texts.ticketNote}
        error={fields.contact}
      />
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
      <button ref={button} type="submit" aria-disabled={busy}>
        {isOrder ? texts.order : texts.ticket}
      </button>
    </form>
  );
}
