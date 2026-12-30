import { useState, type SubmitEvent } from 'react';
import { ApiError, errorMessage, type WidgetChange, type WidgetSettings } from '../api/client';
import { callAwake } from '../auth/session';
import { useGuard } from '../auth/useGuard';
import { Bubble } from '../chat/Bubble';
import '../chat/chat.css';
import { chatColors } from '../chat/look';
import { Field } from '../ui/Field';
import { Snippet } from './Snippet';

export function WidgetForm({ initial }: { initial: WidgetSettings }) {
  const guard = useGuard();
  const [saved, setSaved] = useState(initial);
  const [title, setTitle] = useState(initial.title);
  const [welcomeMessage, setWelcomeMessage] = useState(initial.welcomeMessage);
  const [color, setColor] = useState(initial.color);
  const [websites, setWebsites] = useState(initial.allowedOrigins.join('\n'));
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const allowedOrigins = websites.split(/\s+/).filter(Boolean);
    const change: WidgetChange = { title, welcomeMessage, color, allowedOrigins };
    setBusy(true);
    setErrors({});
    setMessage(null);
    try {
      const next = await guard(
        callAwake<WidgetSettings>('/widget-settings', { method: 'PUT', body: change }),
      );
      setSaved(next);
      setWebsites(next.allowedOrigins.join('\n'));
      setMessage({ ok: true, text: 'Saved. New visitors see it at once.' });
    } catch (error) {
      setErrors(error instanceof ApiError ? error.fields : {});
      setMessage({ ok: false, text: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  // The API names the wrong line, such as "allowedOrigins.1".
  const websiteError = Object.entries(errors).find(([name]) => name.startsWith('allowedOrigins'));

  return (
    <>
      <Snippet settings={saved} />
      <div className="split">
        <form className="panel" noValidate onSubmit={(event) => void save(event)}>
          <h2>How it looks</h2>
          <Field
            label="Title"
            value={title}
            maxLength={60}
            error={errors.title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <Field
            multiline
            label="First message"
            value={welcomeMessage}
            maxLength={300}
            error={errors.welcomeMessage}
            onChange={(event) => setWelcomeMessage(event.target.value)}
          />
          <Field
            label="Color"
            type="color"
            value={color}
            error={errors.color}
            hint="The round button changes its color after you copy the code again."
            onChange={(event) => setColor(event.target.value)}
          />
          <Field
            multiline
            label="Websites that may show the chat"
            value={websites}
            placeholder="https://example.com"
            hint="One per line. Leave it empty to allow every website."
            error={websiteError?.[1]}
            onChange={(event) => setWebsites(event.target.value)}
          />
          <button type="submit" className="primary" aria-disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
          <p
            role={message?.ok === false ? 'alert' : 'status'}
            className={message?.ok === false ? 'problem' : 'hint'}
          >
            {message?.text}
          </p>
        </form>
        <section className="preview-frame" aria-label="Preview">
          <div className="chat" style={chatColors(color)}>
            <header className="chat-head">
              <div>
                <h2>{title || 'Title'}</h2>
                <p>Preview</p>
              </div>
            </header>
            <ul className="messages">
              <Bubble
                message={{ role: 'agent', text: welcomeMessage, outcome: null, sources: [] }}
              />
              <Bubble
                message={{
                  role: 'customer',
                  text: 'A question of a customer',
                  outcome: null,
                  sources: [],
                }}
              />
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
