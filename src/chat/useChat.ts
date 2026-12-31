import { useEffect, useRef, useState } from 'react';
import {
  ApiError,
  callApi,
  errorMessage,
  type Chat,
  type ChatMessage,
  type FormInput,
  type Shop,
  type SentMessage,
  type SentVoice,
  type LiveSession,
  type StartedChat,
  type VoiceLanguage,
} from '../api/client';
import { wakeServer } from '../api/wake';
import { usePolling } from '../ui/usePolling';

/** A person can write at any time, but usually after the agent called one. */
const NEWS_EVERY_MS = 15_000;
const NEWS_EVERY_MS_WHILE_WAITING = 5_000;

export type ShownMessage = Omit<ChatMessage, 'createdAt'> & {
  problem?: string;
  /** A recording of this visit. An earlier one is loaded from the API. */
  sound?: Blob;
  /** A picture of this visit. An earlier one is loaded from the API. */
  photo?: Blob;
  language?: VoiceLanguage;
};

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

const EMPTY: Chat = { status: 'open', agentPaused: false, rating: null, messages: [] };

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
      const chat = await callApi<Chat>('/chat/messages', { accessToken: earlier });
      return { look, token: earlier, ...chat };
    } catch (error) {
      if (!isOver(error)) throw error;
    }
  }
  saveToken(key, look.token);
  return { look, token: look.token, ...EMPTY };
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
  voice: false,
  picture: false,
});

export function useChat(key: string) {
  const [state, setState] = useState<State>({ phase: 'opening' });
  const [messages, setMessages] = useState<ShownMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [stars, setStars] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  /** Who answers the next message. */
  const [{ status, agentPaused }, setMode] = useState<Pick<Chat, 'status' | 'agentPaused'>>(EMPTY);
  /** An answer for a chat that was left must not appear in the new one. */
  const current = useRef(0);

  useEffect(() => {
    const mine = ++current.current;
    openChat(key).then(
      ({ look, token, messages: earlier, rating, ...mode }) => {
        if (mine !== current.current) return;
        setMessages(earlier);
        setStars(rating);
        setMode(mode);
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

  /** Everything else that the server says is an answer to what this page sent. */
  async function lookForTeam() {
    if (state.phase !== 'open') return;
    const mine = current.current;
    const { messages: all, ...mode } = await callApi<Chat>('/chat/messages', {
      accessToken: state.token,
    });
    if (mine !== current.current) return;
    setMode(mode);
    setMessages((shown) => {
      const news = all.filter(
        ({ id, role }) => role === 'team' && !shown.some((message) => message.id === id),
      );
      return news.length > 0 ? [...shown, ...news] : shown;
    });
  }
  const waiting = agentPaused || status === 'needs_human';
  usePolling(
    lookForTeam,
    messages.length === 0 ? null : waiting ? NEWS_EVERY_MS_WHILE_WAITING : NEWS_EVERY_MS,
    messages.length,
  );

  /** Without an answer, a person has taken over. */
  function readAnswer({ status, message }: SentMessage): ShownMessage[] {
    setMode({ status, agentPaused: message === null });
    return message ? [message] : [];
  }

  function open() {
    setState({ phase: 'opening' });
    setMessages([]);
    setMode(EMPTY);
    setStars(null);
    setBusy(false);
    setRound((value) => value + 1);
  }

  /** Shows the question at once, and later the answer or the problem below it. */
  async function deliver(
    question: ShownMessage,
    failedId: string | undefined,
    ask: (token: string) => Promise<ShownMessage[]>,
  ) {
    if (state.phase !== 'open' || busy) return;
    const mine = current.current;
    const { id } = question;
    setMessages((shown) => [...shown.filter((message) => message.id !== failedId), question]);
    setBusy(true);
    try {
      const news = await ask(state.token);
      if (mine !== current.current) return;
      setMessages((shown) => [...shown.filter((message) => message.id !== id), ...news]);
    } catch (error) {
      if (mine !== current.current) return;
      const problem = errorMessage(error);
      setMessages((shown) =>
        shown.map((message) => (message.id === id ? { ...message, problem } : message)),
      );
    } finally {
      if (mine === current.current) setBusy(false);
    }
  }

  return {
    state,
    messages,
    /** A person answers in place of the agent. */
    withPerson: agentPaused,
    busy,
    /** What the customer thinks of the chat, from 1 to 5. */
    stars,
    rate: async (value: number, comment?: string) => {
      if (state.phase !== 'open') return;
      setStars(value);
      await callApi('/chat/rating', {
        method: 'PUT',
        body: { stars: value, comment },
        accessToken: state.token,
      });
    },
    tryAgain: open,
    /** Deletes the messages on the server too. */
    forget: async () => {
      if (state.phase !== 'open') return;
      await callApi('/chat/messages', { method: 'DELETE', accessToken: state.token });
      saveToken(key, null);
      open();
    },
    startNew: () => {
      saveToken(key, null);
      open();
    },
    /** Throws when the API refuses the form, so the form can show why. */
    submitForm: async (input: FormInput) => {
      const { type, body } = input;
      if (state.phase !== 'open') return;
      const mine = current.current;
      const sent = await callApi<SentMessage>(`/chat/${type}`, {
        method: 'POST',
        body,
        accessToken: state.token,
      });
      if (mine !== current.current) return;
      const text =
        type === 'order' ? body.orderNumber : type === 'ticket' ? body.message : input.text;
      const answer = readAnswer(sent);
      setMessages((shown) => [...shown, fromCustomer(text), ...answer]);
    },
    loadShop: () =>
      callApi<Shop>('/chat/shop', {
        accessToken: state.phase === 'open' ? state.token : undefined,
      }),
    /** `failedId` is the message that is sent again. */
    send: (text: string, failedId?: string) => {
      const question = fromCustomer(text);
      return deliver(question, failedId, async (accessToken) => {
        const sent = await callApi<SentMessage>('/chat/messages', {
          method: 'POST',
          body: { text },
          accessToken,
        });
        return [question, ...readAnswer(sent)];
      });
    },
    /** The text of a recording is known only after the AI has listened to it. */
    sendVoice: (sound: Blob, language?: VoiceLanguage, failedId?: string) => {
      const asked = { ...fromCustomer(''), voice: true, sound, language };
      return deliver(asked, failedId, async (accessToken) => {
        const path = `/chat/voice-messages${language ? `?language=${language}` : ''}`;
        const { question, ...sent } = await callApi<SentVoice>(path, {
          method: 'POST',
          body: sound,
          accessToken,
        });
        return [{ ...question, sound }, ...readAnswer(sent)];
      });
    },
    /** The server adds what the picture shows to the text. */
    sendPicture: (photo: Blob, caption: string, failedId?: string) => {
      const asked = { ...fromCustomer(caption), picture: true, photo };
      return deliver(asked, failedId, async (accessToken) => {
        const { question, ...sent } = await callApi<SentVoice>('/chat/pictures', {
          method: 'POST',
          body: photo,
          caption,
          accessToken,
        });
        return [{ ...question, photo }, ...readAnswer(sent)];
      });
    },
    loadPicture: (id: string): Promise<Blob> =>
      callApi<Blob>(`/chat/messages/${id}/picture`, {
        accessToken: state.phase === 'open' ? state.token : undefined,
      }),
    /** The words of a recording, for the text box. */
    transcribe: async (sound: Blob, language: VoiceLanguage): Promise<string> => {
      if (state.phase !== 'open') return '';
      const { text } = await callApi<{ text: string }>(`/chat/transcript?language=${language}`, {
        method: 'POST',
        body: sound,
        accessToken: state.token,
      });
      return text;
    },
    /** Lets the browser turn speech into text word by word. */
    openLive: (language: VoiceLanguage): Promise<LiveSession> =>
      callApi<LiveSession>(`/chat/live-voice?language=${language}`, {
        method: 'POST',
        accessToken: state.phase === 'open' ? state.token : undefined,
      }),
    loadVoice: (id: string): Promise<Blob> =>
      callApi<Blob>(`/chat/messages/${id}/voice`, {
        accessToken: state.phase === 'open' ? state.token : undefined,
      }),
  };
}
