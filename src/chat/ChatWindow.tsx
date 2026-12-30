import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useIsSlow } from '../ui/useIsSlow';
import { Bubble, Typing } from './Bubble';
import { ChatForm } from './ChatForm';
import './chat.css';
import { chatColors } from './look';
import { useChat } from './useChat';

const MAX_LENGTH = 1000;

type Props = {
  widgetKey: string;
  /** Stands in the text box at the start. The customer decides whether to send it. */
  question?: string;
  /** Hides the widget on the website around it. */
  onClose?: () => void;
};

/** The whole widget. */
export function ChatWindow({ widgetKey, question = '', onClose }: Props) {
  const { state, messages, busy, tryAgain, startNew, send, submitForm } = useChat(widgetKey);
  const [text, setText] = useState(question.slice(0, MAX_LENGTH));
  const list = useRef<HTMLUListElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const slow = useIsSlow(state.phase === 'opening');
  const look = state.phase === 'open' ? state.look : null;

  useEffect(() => {
    if (look) input.current?.focus();
  }, [look]);

  useEffect(() => {
    list.current?.scrollTo?.({ top: list.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, busy]);

  useEffect(() => {
    if (!onClose) return;
    const close = (event: globalThis.KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);

  /** `embed.js` sends this when the website suggests a question in an open chat. */
  useEffect(() => {
    const suggest = ({
      source,
      data,
    }: MessageEvent<{ type?: unknown; question?: unknown } | null>) => {
      if (source !== window.parent || data?.type !== 'ai-support-agent:ask') return;
      if (typeof data.question !== 'string') return;
      setText(data.question.slice(0, MAX_LENGTH));
      input.current?.focus();
    };
    window.addEventListener('message', suggest);
    return () => window.removeEventListener('message', suggest);
  }, []);

  function submit() {
    const message = text.trim();
    if (!message || busy) return;
    setText('');
    void send(message);
  }

  /** Enter sends, but not while a word is still being put together, as in Bengali or Chinese. */
  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  }

  return (
    <main className="chat" style={look ? chatColors(look.color) : undefined}>
      <title>{look ? `${look.title} · ${look.businessName}` : 'Chat'}</title>
      <header className="chat-head">
        <div>
          <h1>{look?.title ?? 'Chat'}</h1>
          <p>{look?.businessName}</p>
        </div>
        {messages.length > 0 && (
          <button type="button" aria-label="Start a new chat" title="New chat" onClick={startNew}>
            <Icon path="M10 4v12M4 10h12" />
          </button>
        )}
        {onClose && (
          <button type="button" aria-label="Close the chat" onClick={onClose}>
            <Icon path="M5 5l10 10M15 5L5 15" />
          </button>
        )}
      </header>
      <ul className="messages" ref={list} role="log" aria-label="Messages">
        {state.phase === 'opening' && (
          <li role="status">
            {slow ? 'The assistant is waking up. This can take about a minute.' : 'Opening…'}
          </li>
        )}
        {state.phase === 'failed' && (
          <li>
            <p role="alert">{state.problem}</p>
            <button type="button" onClick={tryAgain}>
              Try again
            </button>
          </li>
        )}
        {look && (
          <Bubble
            message={{ role: 'agent', text: look.welcomeMessage, outcome: null, sources: [] }}
          />
        )}
        {messages.map((message, index) => (
          <Bubble key={message.id} message={message}>
            {message.problem && (
              <>
                <p className="problem" role="alert">
                  {message.problem}
                </p>
                <button type="button" onClick={() => void send(message.text, message.id)}>
                  Send again
                </button>
              </>
            )}
            {message.form && index === messages.length - 1 && (
              <ChatForm form={message.form} text={message.text} onSubmit={submitForm} />
            )}
          </Bubble>
        ))}
        {busy && <Typing />}
      </ul>
      {look && (
        <>
          <form
            className="composer"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <textarea
              ref={input}
              rows={1}
              aria-label="Your message"
              placeholder="Write a message"
              maxLength={MAX_LENGTH}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={onKeyDown}
            />
            <button type="submit" aria-disabled={busy}>
              Send
            </button>
          </form>
          <p className="chat-note">
            An AI answers and can be wrong. Google processes the messages, so share nothing private.
          </p>
        </>
      )}
    </main>
  );
}

function Icon({ path }: { path: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <path d={path} stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
    </svg>
  );
}
