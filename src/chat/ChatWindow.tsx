import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { errorMessage } from '../api/client';
import { useIsSlow } from '../ui/useIsSlow';
import { Bubble, Typing } from './Bubble';
import { ChatForm } from './ChatForm';
import './chat.css';
import { Icon } from './Icon';
import { chatColors } from './look';
import { canRecord, startRecording, type Recording } from './recorder';
import { RecorderBar } from './RecorderBar';
import { useChat } from './useChat';
import { VoicePlayer } from './VoicePlayer';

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
  const chat = useChat(widgetKey);
  const { state, messages, busy, tryAgain, startNew, send, sendVoice, submitForm } = chat;
  const [recording, setRecording] = useState<Recording | null>(null);
  const [voiceState, setVoiceState] = useState<'idle' | 'starting' | 'writing'>('idle');
  const [voiceProblem, setVoiceProblem] = useState<string | null>(null);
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

  /** `embed.js` sends these: the chat was hidden, or the website suggests a question. */
  useEffect(() => {
    const suggest = ({
      source,
      data,
    }: MessageEvent<{ type?: unknown; question?: unknown } | null>) => {
      if (source !== window.parent) return;
      if (data?.type === 'ai-support-agent:hidden') setRecording(null);
      if (data?.type !== 'ai-support-agent:ask') return;
      if (typeof data.question !== 'string') return;
      setText(data.question.slice(0, MAX_LENGTH));
      input.current?.focus();
    };
    window.addEventListener('message', suggest);
    return () => window.removeEventListener('message', suggest);
  }, []);

  // The microphone must not stay on when the chat is gone.
  useEffect(() => () => recording?.cancel(), [recording]);

  // Once the words are there, the customer checks them.
  const wasWriting = useRef(false);
  useEffect(() => {
    if (wasWriting.current && voiceState === 'idle') input.current?.focus();
    wasWriting.current = voiceState === 'writing';
  }, [voiceState]);

  async function record() {
    if (voiceState !== 'idle') return;
    setVoiceProblem(null);
    setVoiceState('starting');
    try {
      setRecording(await startRecording());
    } catch (error) {
      setVoiceProblem(error instanceof Error ? error.message : errorMessage(error));
    } finally {
      setVoiceState('idle');
    }
  }

  /** The words are added to what is already in the text box. The customer still sends them. */
  async function writeDown(sound: Blob) {
    setRecording(null);
    setVoiceState('writing');
    try {
      const words = await chat.transcribe(sound);
      setText((typed) => [typed.trim(), words].filter(Boolean).join(' ').slice(0, MAX_LENGTH));
    } catch (error) {
      setVoiceProblem(errorMessage(error));
    } finally {
      setVoiceState('idle');
    }
  }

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
          <button
            type="button"
            aria-label="Start a new chat"
            title="New chat"
            onClick={() => {
              setRecording(null);
              startNew();
            }}
          >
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
          <Bubble
            key={message.id}
            message={message}
            player={
              message.voice && (
                <VoicePlayer
                  load={() =>
                    message.sound ? Promise.resolve(message.sound) : chat.loadVoice(message.id)
                  }
                />
              )
            }
          >
            {message.problem && (
              <>
                <p className="problem" role="alert">
                  {message.problem}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    void (message.sound
                      ? sendVoice(message.sound, message.id)
                      : send(message.text, message.id))
                  }
                >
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
          {voiceProblem && (
            <p className="problem voice-problem" role="alert">
              {voiceProblem}
            </p>
          )}
          {recording ? (
            <RecorderBar
              recording={recording}
              busy={busy}
              onWrite={(sound) => void writeDown(sound)}
              onSend={(sound) => {
                setRecording(null);
                void sendVoice(sound);
              }}
              onCancel={() => setRecording(null)}
            />
          ) : (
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
                placeholder={
                  voiceState === 'writing' ? 'Writing down your words…' : 'Write a message'
                }
                maxLength={MAX_LENGTH}
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={onKeyDown}
              />
              {canRecord() && (
                <button
                  type="button"
                  className="mic"
                  aria-label="Speak instead of typing"
                  title="Speak"
                  data-state={voiceState}
                  aria-disabled={voiceState !== 'idle'}
                  onClick={() => void record()}
                >
                  <Icon path="M10 2.5a2.5 2.5 0 0 0-2.5 2.5v4.5a2.5 2.5 0 0 0 5 0V5A2.5 2.5 0 0 0 10 2.5ZM4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5" />
                </button>
              )}
              <button type="submit" aria-disabled={busy}>
                Send
              </button>
            </form>
          )}
          <p className="chat-note">
            {recording
              ? 'Google turns your voice into text, so say nothing private. A voice message is deleted after 30 days.'
              : 'An AI answers and can be wrong. Google processes the messages, so share nothing private.'}
          </p>
        </>
      )}
    </main>
  );
}
