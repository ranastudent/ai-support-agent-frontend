import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { CHAT_SLOW_AFTER_MS } from '../api/wake';
import { useIsSlow } from '../ui/useIsSlow';
import { WakingNote } from '../ui/Waking';
import { Bubble, Typing } from './Bubble';
import { ChatForm } from './ChatForm';
import './chat.css';
import { Icon } from '../ui/Icon';
import { chatColors } from './look';
import { joinWords } from './live';
import { MAX_CAPTION, shrinkPicture } from './picture';
import { PictureView } from './PictureView';
import { canRecord } from './recorder';
import { ConfirmButton } from '../ui/ConfirmButton';
import { Rating } from './Rating';
import { RecorderBar } from './RecorderBar';
import { useChat, type ShownMessage } from './useChat';
import { useVoice } from './useVoice';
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
  const { state, messages, busy, tryAgain, startNew, send, submitForm } = chat;
  const { sendVoice, sendPicture } = chat;
  const [text, setText] = useState(question.slice(0, MAX_LENGTH));
  const [photo, setPhoto] = useState<Blob | null>(null);
  /** Tells the preview that another picture was chosen. */
  const [photoKey, setPhotoKey] = useState(0);
  const [photoProblem, setPhotoProblem] = useState<string | null>(null);
  const filePicker = useRef<HTMLInputElement>(null);
  const voice = useVoice({
    openLive: chat.openLive,
    transcribe: chat.transcribe,
    // The words are added to what is already in the text box. The customer still sends them.
    onText: (words) => setText((typed) => joinWords(typed, words).slice(0, MAX_LENGTH)),
  });
  const { phase, cancel: cancelVoice } = voice;
  const speaking = phase === 'speaking' || phase === 'writing';
  const list = useRef<HTMLUListElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const slow = useIsSlow(state.phase === 'opening', CHAT_SLOW_AFTER_MS);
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
      if (data?.type === 'ai-support-agent:hidden') cancelVoice();
      if (data?.type !== 'ai-support-agent:ask') return;
      if (typeof data.question !== 'string') return;
      setText(data.question.slice(0, MAX_LENGTH));
      input.current?.focus();
    };
    window.addEventListener('message', suggest);
    return () => window.removeEventListener('message', suggest);
  }, [cancelVoice]);

  // Once the words are there, the customer checks them.
  const wasWriting = useRef(false);
  useEffect(() => {
    if (wasWriting.current && phase === 'idle') input.current?.focus();
    wasWriting.current = phase === 'writing';
  }, [phase]);

  // The newest words must be in view while the customer speaks.
  useEffect(() => {
    if (input.current && voice.words) input.current.scrollTop = input.current.scrollHeight;
  }, [voice.words]);

  function submit() {
    const message = text.trim();
    if ((!message && !photo) || busy || speaking) return;
    if (photo && message.length > MAX_CAPTION) {
      setPhotoProblem(`With a picture, write ${MAX_CAPTION} characters at most.`);
      return;
    }
    setText('');
    setPhoto(null);
    setPhotoProblem(null);
    void (photo ? sendPicture(photo, message) : send(message));
  }

  async function choosePicture(file: File | undefined) {
    if (!file) return;
    setPhotoProblem(null);
    try {
      setPhoto(await shrinkPicture(file));
      setPhotoKey((key) => key + 1);
      input.current?.focus();
    } catch {
      setPhotoProblem('This file is no picture that the browser can read.');
    }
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
              cancelVoice();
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
        {state.phase === 'opening' && <li role="status">{slow ? <WakingNote /> : 'Opening…'}</li>}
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
              message.voice ? (
                <VoicePlayer
                  load={() =>
                    message.sound ? Promise.resolve(message.sound) : chat.loadVoice(message.id)
                  }
                />
              ) : (
                message.picture && (
                  <PictureView
                    alt="Your picture"
                    load={() =>
                      message.photo ? Promise.resolve(message.photo) : chat.loadPicture(message.id)
                    }
                  />
                )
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
                      ? sendVoice(message.sound, message.language, message.id)
                      : message.photo
                        ? sendPicture(message.photo, message.text, message.id)
                        : send(message.text, message.id))
                  }
                >
                  Send again
                </button>
              </>
            )}
            {message.form && index === messages.length - 1 && (
              <ChatForm
                form={message.form}
                text={message.text}
                loadShop={chat.loadShop}
                onSubmit={submitForm}
              />
            )}
          </Bubble>
        ))}
        {busy && <Typing />}
        {!busy && canBeRated(messages) && <Rating stars={chat.stars} onRate={chat.rate} />}
      </ul>
      {look && (
        <>
          {voice.problem && (
            <p className="problem voice-problem" role="alert">
              {voice.problem}
            </p>
          )}
          {photoProblem && (
            <p className="problem voice-problem" role="alert">
              {photoProblem}
            </p>
          )}
          {photo && !speaking && (
            <div className="photo-ready">
              <PictureView
                key={photoKey}
                alt="The picture you will send"
                load={() => Promise.resolve(photo)}
              />
              <span>Ask something about it, or just send it.</span>
              <button type="button" aria-label="Remove the picture" onClick={() => setPhoto(null)}>
                <Icon path="M5 5l10 10M15 5L5 15" />
              </button>
            </div>
          )}
          <form
            className="composer"
            data-speaking={speaking}
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <textarea
              ref={input}
              rows={1}
              aria-label="Your message"
              placeholder={speaking ? 'Speak. Your words appear here.' : 'Write a message'}
              maxLength={MAX_LENGTH}
              readOnly={speaking}
              value={speaking ? joinWords(text, voice.words) : text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={onKeyDown}
            />
            {!speaking && (
              <>
                <input
                  ref={filePicker}
                  type="file"
                  accept="image/*"
                  hidden
                  aria-label="Picture"
                  onChange={(event) => {
                    void choosePicture(event.target.files?.[0]);
                    // The same picture can be chosen again after it was removed.
                    event.target.value = '';
                  }}
                />
                <button
                  type="button"
                  className="mic"
                  aria-label="Send a picture"
                  title="Picture"
                  onClick={() => filePicker.current?.click()}
                >
                  <Icon path="M3 6.5h3.2L7.6 4.5h4.8l1.4 2H17v9H3ZM10 13.4a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4Z" />
                </button>
              </>
            )}
            {!speaking && canRecord() && (
              <button
                type="button"
                className="mic"
                aria-label="Speak instead of typing"
                title="Speak"
                aria-disabled={phase === 'starting'}
                onClick={() => phase === 'idle' && void voice.start()}
              >
                <Icon path="M10 2.5a2.5 2.5 0 0 0-2.5 2.5v4.5a2.5 2.5 0 0 0 5 0V5A2.5 2.5 0 0 0 10 2.5ZM4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5" />
              </button>
            )}
            {!speaking && (
              <button type="submit" aria-disabled={busy}>
                Send
              </button>
            )}
          </form>
          {speaking && voice.recording && (
            <RecorderBar
              recording={voice.recording}
              language={voice.language}
              onLanguage={voice.choose}
              writing={phase === 'writing'}
              busy={busy}
              onDone={() => void voice.finish()}
              onSend={() => {
                const { language } = voice;
                void voice.takeSound().then((sound) => sound && sendVoice(sound, language));
              }}
              onCancel={cancelVoice}
            />
          )}
          <p className="chat-note">
            {speaking
              ? 'Google turns your voice into text, so say nothing private. A voice message is deleted after 30 days.'
              : photo
                ? 'Google describes your picture to the AI, so show nothing private. It is deleted after 30 days.'
                : chat.withPerson
                  ? 'A person from the team reads this chat, and the answer appears here.'
                  : 'An AI answers and can be wrong. Google processes the messages, so share nothing private.'}{' '}
            <a href="/privacy" target="_blank" rel="noreferrer">
              Privacy
            </a>
          </p>
          {messages.length > 0 && !speaking && !busy && (
            <div className="chat-delete">
              <ConfirmButton
                label="Delete this chat"
                question="Your messages, pictures and requests to the team are deleted for good. An order stays with the shop."
                confirm="Delete"
                onConfirm={async () => {
                  cancelVoice();
                  await chat.forget();
                }}
              />
            </div>
          )}
        </>
      )}
    </main>
  );
}

/** Once the customer got something, and no form is waiting for them. */
function canBeRated(messages: ShownMessage[]): boolean {
  const last = messages.at(-1);
  if (!last || last.form || last.problem) return false;
  return messages.some(({ role, outcome }) => role === 'team' || outcome === 'answered');
}
