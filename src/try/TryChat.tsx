import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useIsDark } from '../theme/ThemeSwitch';
import { DEMO_KEY, QUESTIONS } from './demo-shop';
import './try.css';

type Props = { startsOpen?: boolean };

/**
 * The live chat of the demo shop inside our own page, so that a visitor can use the agent without
 * an account and without a website. It is the same frame that `embed.js` puts on a website.
 */
export function TryChat({ startsOpen = false }: Props) {
  const isDark = useIsDark();
  const theme = isDark ? 'dark' : 'light';
  const frame = useRef<HTMLIFrameElement>(null);
  // The address of the frame must not change later, or the chat would load again.
  const address = (question = '') =>
    `/widget.html?${new URLSearchParams({ key: DEMO_KEY, theme, ...(question && { ask: question }) })}`;
  const [source, setSource] = useState<string | null>(() => (startsOpen ? address() : null));

  useEffect(() => {
    const listen = (event: MessageEvent) => {
      const isOurs = frame.current && event.source === frame.current.contentWindow;
      if (isOurs && event.data === 'ai-support-agent:close') setSource(null);
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, []);

  const tell = (message: object) =>
    frame.current?.contentWindow?.postMessage(message, location.origin);
  useEffect(() => tell({ type: 'ai-support-agent:theme', theme }), [theme]);

  function ask(question: string) {
    if (source) tell({ type: 'ai-support-agent:ask', question });
    else setSource(address(question));
    frame.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  }

  return (
    <section className="try" id="try" aria-labelledby="try-heading">
      <div>
        <h2 id="try-heading">Try it now, as a customer</h2>
        <p>
          This is the real agent of Meghla Tea House, an invented tea shop. You need no account and
          no website. Pick a question and press Send, or write your own in English, বাংলা or
          Banglish.
        </p>
        <ul className="try-questions">
          {QUESTIONS.map(({ text, lang }) => (
            <li key={text}>
              <button type="button" lang={lang} onClick={() => ask(text)}>
                {text}
              </button>
            </li>
          ))}
        </ul>
        <p className="hint">
          For the order, use the email <code>tanvir@example.com</code>. Visitors in the EEA,
          Switzerland and the UK cannot use the live chat, but they can read{' '}
          <a href="/#saved">saved answers</a>.
        </p>
        <p>
          <a href="/shop.html">See the chat on the page of the shop</a>, or{' '}
          <Link to="/signup">create an account</Link> and let it answer from your own files.
        </p>
      </div>
      <div className="try-chat">
        {source ? (
          <iframe ref={frame} title="Chat with the demo shop" src={source} allow="microphone" />
        ) : (
          <div className="try-start">
            <p className="try-bubble">Assalamu alaikum! Ask me about our teas and delivery.</p>
            <button type="button" className="primary" onClick={() => setSource(address())}>
              Start the chat
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/** A page of its own, so that the chat has an address to share. */
export function TryPage() {
  return (
    <main className="home">
      <title>Try the chat · AI Support Agent</title>
      <TryChat startsOpen />
    </main>
  );
}
