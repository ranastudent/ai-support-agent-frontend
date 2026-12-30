import { useEffect, useRef, useState } from 'react';
import {
  ApiError,
  callApi,
  errorMessage,
  type Chat,
  type ChatMessage,
  type FormInput,
  type SentMessage,
  type StartedChat,
} from '../api/client';
import { wakeServer } from '../api/wake';

export type ShownMessage = Omit<ChatMessage, 'createdAt'> & { problem?: string };

type State =
  | { phase: 'opening' }
  | { phase: 'failed'; problem: string }
  | { phase: 'open'; token: string; look: StartedChat };

const storageKey = (key: string) => `chat:${key}`;

/** Browsers can forbid storage inside another website. The chat then lasts until it is closed. */
function readToken(key: string): string | null {
  try {
    return localStorage.getItem(storageKey(key));
  } catch {
    return null;
  }
}

function saveToken(key: string, token: string | null) {
  try {
    if (token) localStorage.setItem(storageKey(key), token);
    else localStorage.removeItem(storageKey(key));
  } catch {
    // See `readToken`.
  }
}

/** The website around the widget. The browser reports it, so the website cannot choose it. */
function readWebsite(): string | undefined {
  if (window.parent === window) return location.origin;
  return URL.parse(document.referrer)?.origin;
}

async function openChat(key: string) {
  await wakeServer();
  const look = await callApi<StartedChat>('/chat', {
    method: 'POST',
    body: {
      key,
      website: readWebsite(),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  });
  const earlier = readToken(key);
  if (earlier) {
    try {
      const { messages } = await callApi<Chat>('/chat/messages', { accessToken: earlier });
      return { look, token: earlier, messages };
    } catch (error) {
      if (!isOver(error)) throw error;
    }
  }
  saveToken(key, look.token);
  return { look, token: look.token, messages: [] };
}

const isOver = (error: unknown) => error instanceof ApiError && error.status === 401;

/** Shown at once. After a reload, the message of the server takes its place. */
const fromCustomer = (text: string): ShownMessage => ({
  id: crypto.randomUUID(),
  role: 'customer',
  text,
  outcome: null,
  form: null,
  sources: [],
});

export function useChat(key: string) {
  const [state, setState] = useState<State>({ phase: 'opening' });
  const [messages, setMessages] = useState<ShownMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);
  /** An answer for a chat that was left must not appear in the new one. */
  const current = useRef(0);

  useEffect(() => {
    const mine = ++current.current;
    openChat(key).then(
      ({ look, token, messages: earlier }) => {
        if (mine !== current.current) return;
        setMessages(earlier);
        setState({ phase: 'open', token, look });
      },
      (error: unknown) => {
        if (mine === current.current) setState({ phase: 'failed', problem: errorMessage(error) });
      },
    );
    return () => {
      current.current += 1;
    };
  }, [key, round]);

  function open() {
    setState({ phase: 'opening' });
    setMessages([]);
    setBusy(false);
    setRound((value) => value + 1);
  }

  return {
    state,
    messages,
    busy,
    tryAgain: open,
    startNew: () => {
      saveToken(key, null);
      open();
    },
    /** Throws when the API refuses the form, so the form can show why. */
    submitForm: async ({ type, body }: FormInput) => {
      if (state.phase !== 'open') return;
      const mine = current.current;
      const { message } = await callApi<SentMessage>(`/chat/${type}`, {
        method: 'POST',
        body,
        accessToken: state.token,
      });
      if (mine !== current.current) return;
      const text = type === 'order' ? body.orderNumber : body.message;
      setMessages((shown) => [...shown, fromCustomer(text), message]);
    },
    /** `failedId` is the message that is sent again. */
    send: async (text: string, failedId?: string) => {
      if (state.phase !== 'open' || busy) return;
      const mine = current.current;
      const question = fromCustomer(text);
      const { id } = question;
      setMessages((shown) => [...shown.filter((message) => message.id !== failedId), question]);
      setBusy(true);
      try {
        const { message } = await callApi<SentMessage>('/chat/messages', {
          method: 'POST',
          body: { text },
          accessToken: state.token,
        });
        if (mine === current.current) setMessages((shown) => [...shown, message]);
      } catch (error) {
        if (mine !== current.current) return;
        const problem = errorMessage(error);
        setMessages((shown) =>
          shown.map((message) => (message.id === id ? { ...message, problem } : message)),
        );
      } finally {
        if (mine === current.current) setBusy(false);
      }
    },
  };
}
