import type { LiveSession } from '../api/client';

/** After the last sound, the AI service still corrects its last words. */
const LAST_WORDS_MS = 2_500;
const QUIET_MS = 600;

export type LiveWords = {
  /** Waits for the last words. Null when the connection did not work. */
  finish: () => Promise<string | null>;
  cancel: () => void;
};

type ServerMessage = {
  setupComplete?: unknown;
  serverContent?: {
    /** A guess at the words that are being spoken. Each one replaces the guess before it. */
    interimInputTranscription?: { text?: string };
    /** The words of a finished sentence. */
    inputTranscription?: { text?: string };
  };
};

export const joinWords = (...parts: string[]) =>
  parts
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ');

/** Sends the sound to the AI service while the customer speaks, and shows the words at once. */
export function startLiveWords(
  stream: MediaStream,
  open: () => Promise<LiveSession>,
  onWords: (words: string) => void,
): LiveWords {
  const waiting: string[] = [];
  let socket: WebSocket | null = null;
  let ready = false;
  let failed = false;
  let over = false;
  let finished = '';
  let guess = '';
  let lastNewsAt = 0;

  const context = new AudioContext();
  let recorder: AudioWorkletNode | null = null;

  const send = (message: object) => {
    const text = JSON.stringify(message);
    if (ready && socket?.readyState === WebSocket.OPEN) socket.send(text);
    // What is said before the connection stands must not be lost.
    else waiting.push(text);
  };
  const stop = () => {
    over = true;
    if (context.state !== 'closed') void context.close();
    socket?.close();
  };
  const fail = () => {
    failed = true;
    if (!over) stop();
  };

  async function listen() {
    await context.audioWorklet.addModule('/pcm-worklet.js');
    if (over) return;
    recorder = new AudioWorkletNode(context, 'pcm');
    recorder.port.addEventListener('message', ({ data }: MessageEvent<ArrayBuffer | 'done'>) => {
      if (data === 'done') return;
      send({
        realtimeInput: { audio: { mimeType: 'audio/pcm;rate=16000', data: toBase64(data) } },
      });
    });
    recorder.port.start();
    context.createMediaStreamSource(stream).connect(recorder);
  }

  async function connect() {
    const { url, setup } = await open();
    if (over) return;
    socket = new WebSocket(url);
    // The service sends its JSON as bytes.
    socket.binaryType = 'arraybuffer';
    socket.addEventListener('open', () => socket?.send(JSON.stringify({ setup })));
    socket.addEventListener('close', () => !over && fail());
    socket.addEventListener('message', ({ data }: MessageEvent<ArrayBuffer | string>) => {
      const text = typeof data === 'string' ? data : new TextDecoder().decode(data);
      read(JSON.parse(text) as ServerMessage);
    });
  }

  function read({ setupComplete, serverContent }: ServerMessage) {
    if (setupComplete) {
      ready = true;
      for (const message of waiting.splice(0)) socket?.send(message);
    }
    const { interimInputTranscription: interim, inputTranscription: final } = serverContent ?? {};
    if (!interim && !final) return;
    lastNewsAt = Date.now();
    if (interim) guess = interim.text ?? '';
    if (final) {
      finished = joinWords(finished, final.text ?? '');
      guess = '';
    }
    if (!over) onWords(joinWords(finished, guess));
  }

  /** Sends the last piece of sound, which is shorter than the others. */
  const flush = () =>
    new Promise<void>((resolve) => {
      if (!recorder) return resolve();
      const timer = setTimeout(resolve, 300);
      recorder.port.addEventListener('message', ({ data }: MessageEvent) => {
        if (data !== 'done') return;
        clearTimeout(timer);
        resolve();
      });
      recorder.port.postMessage('flush');
    });

  listen().catch(fail);
  connect().catch(fail);

  return {
    finish: async () => {
      if (failed) return null;
      await flush();
      send({ realtimeInput: { audioStreamEnd: true } });
      const endedAt = Date.now();
      lastNewsAt = endedAt;
      while (!failed && Date.now() - endedAt < LAST_WORDS_MS) {
        if (guess === '' && Date.now() - lastNewsAt >= QUIET_MS) break;
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      const words = joinWords(finished, guess);
      if (failed || !ready) {
        stop();
        return words || null;
      }
      stop();
      return words;
    },
    cancel: stop,
  };
}

function toBase64(sound: ArrayBuffer): string {
  let text = '';
  for (const byte of new Uint8Array(sound)) text += String.fromCharCode(byte);
  return btoa(text);
}
