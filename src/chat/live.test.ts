import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { startLiveWords } from './live';

class FakeSocket extends EventTarget {
  static readonly OPEN = 1;
  static last: FakeSocket;
  readyState = 1;
  sent: string[] = [];
  constructor(readonly url: string) {
    super();
    FakeSocket.last = this;
  }
  send(text: string) {
    this.sent.push(text);
  }
  close() {
    this.readyState = 3;
  }
  receive(message: object) {
    const data = new TextEncoder().encode(JSON.stringify(message)).buffer;
    this.dispatchEvent(new MessageEvent('message', { data }));
  }
}

let port: MessagePort;
const wait = (ms = 0) => vi.advanceTimersByTimeAsync(ms);
const session = { url: 'wss://ai.example.com', setup: { model: 'live' } };
const onWords = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  onWords.mockReset();
  vi.stubGlobal('WebSocket', FakeSocket);
  vi.stubGlobal(
    'AudioContext',
    class {
      state = 'running';
      audioWorklet = { addModule: () => Promise.resolve() };
      createMediaStreamSource = () => ({ connect: () => undefined });
      close = () => Promise.resolve();
    },
  );
  vi.stubGlobal(
    'AudioWorkletNode',
    class {
      port = Object.assign(new EventTarget(), {
        start: () => undefined,
        postMessage: () => this.port.dispatchEvent(new MessageEvent('message', { data: 'done' })),
      });
      constructor() {
        port = this.port as unknown as MessagePort;
      }
    },
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const hear = (byte: number) =>
  port.dispatchEvent(new MessageEvent('message', { data: new Uint8Array([byte]).buffer }));

it('keeps the first sounds, replaces each guess and adds finished sentences', async () => {
  const live = startLiveWords({} as MediaStream, () => Promise.resolve(session), onWords);
  await wait();
  hear(1);
  const socket = FakeSocket.last;
  socket.dispatchEvent(new Event('open'));
  expect(socket.sent).toEqual(['{"setup":{"model":"live"}}']);
  socket.receive({ setupComplete: {} });
  expect(socket.sent[1]).toContain('"data":"AQ=="');

  const guess = (text: string) =>
    socket.receive({ serverContent: { interimInputTranscription: { text } } });
  guess('চায়ের');
  guess('চায়ের দাম');
  socket.receive({ serverContent: { inputTranscription: { text: 'চায়ের দাম কত? ' } } });
  guess('আর');
  expect(onWords.mock.calls.flat()).toEqual([
    'চায়ের',
    'চায়ের দাম',
    'চায়ের দাম কত?',
    'চায়ের দাম কত? আর',
  ]);

  const finished = live.finish();
  await wait(300);
  expect(socket.sent.at(-1)).toContain('audioStreamEnd');
  socket.receive({ serverContent: { inputTranscription: { text: 'আর কফি?' } } });
  await wait(1000);
  expect(await finished).toBe('চায়ের দাম কত? আর কফি?');
  expect(socket.readyState).toBe(3);
});

it('gives null when the connection cannot be opened', async () => {
  const live = startLiveWords({} as MediaStream, () => Promise.reject(new Error('no')), onWords);
  await wait();
  expect(await live.finish()).toBeNull();
});
