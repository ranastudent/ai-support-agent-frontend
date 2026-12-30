import { useEffect, useState } from 'react';
import { Bubble, Typing } from '../chat/Bubble';
import '../chat/chat.css';
import { SHEET, STORIES, type Story } from './story';

const THINKING_MS = 900;

/** Shows the idea of the product with fixed texts. Nothing is sent to the server. */
export function Demo() {
  const [story, setStory] = useState<Story>(STORIES[0]);
  const [answered, setAnswered] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAnswered(true), THINKING_MS);
    return () => clearTimeout(timer);
  }, [story]);

  function ask(next: Story) {
    if (next === story) return;
    setAnswered(false);
    setStory(next);
  }

  const proof = answered ? story.line : null;
  return (
    <section className="demo" aria-labelledby="demo-heading">
      <div className="demo-questions">
        <h2 id="demo-heading">Ask this shop something</h2>
        {STORIES.map((option) => (
          <button
            key={option.question}
            type="button"
            aria-pressed={option === story}
            onClick={() => ask(option)}
          >
            {option.question}
          </button>
        ))}
      </div>
      <article className="sheet" aria-label={`Document: ${SHEET.title}`}>
        <h3>{SHEET.title}</h3>
        {SHEET.lines.map((line, index) => (
          <p key={line} className={proof !== null && proof !== index ? 'dim' : undefined}>
            {proof === index ? <Proof line={line} quote={story.quote} /> : line}
          </p>
        ))}
      </article>
      <div className="demo-chat">
        <div className="chat">
          <header className="chat-head">
            <div>
              <h2>Ask us anything</h2>
              <p>An example with fixed answers</p>
            </div>
          </header>
          <ul className="messages" key={story.question} role="log" aria-label="Example chat">
            <Bubble
              message={{ role: 'customer', text: story.question, outcome: null, sources: [] }}
            />
            {answered ? (
              <Bubble
                message={{
                  role: 'agent',
                  text: story.answer,
                  outcome: story.line === null ? 'handover' : 'answered',
                  sources:
                    story.line === null
                      ? []
                      : [{ document: SHEET.name, page: 1, quote: story.quote }],
                }}
              />
            ) : (
              <Typing />
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Proof({ line, quote }: { line: string; quote: string }) {
  return (
    <>
      <mark>{quote}</mark>
      {line.slice(quote.length)}
    </>
  );
}
