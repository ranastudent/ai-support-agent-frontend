import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChatMessage, Shop, StartedChat } from '../api/client';
import { resetWakeState, RETRY_EVERY_MS, CHAT_SLOW_AFTER_MS } from '../api/wake';
import { ChatWindow } from './ChatWindow';
import { textOn } from './look';
import { startLiveWords } from './live';
import { shrinkPicture } from './picture';
import { startRecording } from './recorder';

vi.mock('./live', async (original) => ({
  ...(await original<typeof import('./live')>()),
  startLiveWords: vi.fn(),
}));

vi.mock('./picture', async (original) => ({
  ...(await original<typeof import('./picture')>()),
  shrinkPicture: vi.fn(),
}));

vi.mock('./recorder', async (original) => ({
  ...(await original<typeof import('./recorder')>()),
  canRecord: () => true,
  startRecording: vi.fn(),
}));

const look: StartedChat = {
  token: 'new-token',
  expiresInSeconds: 86_400,
  businessName: 'Dhaka Tea House',
  title: 'Ask us',
  welcomeMessage: 'Hello! Ask me about tea.',
  color: '#ffee00',
};
const message = (changes: Partial<ChatMessage> = {}): ChatMessage => ({
  id: crypto.randomUUID(),
  role: 'agent',
  text: 'It costs 30 taka.',
  outcome: 'answered',
  form: null,
  sources: [{ document: 'menu.pdf', page: 2, quote: 'Green tea, 30 taka' }],
  voice: false,
  picture: false,
  createdAt: '2026-12-30T10:00:00.000Z',
  ...changes,
});
const refusal = (status: number, text: string) => () =>
  Response.json({ error: { code: 'x', message: text } }, { status });

type Handler = (init: RequestInit) => Response | Promise<Response>;
let api: Record<string, Handler>;
const calls: { call: string; body: unknown; token: string | null }[] = [];

const wait = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
const open = async (onClose?: () => void, question?: string) => {
  render(<ChatWindow widgetKey="w_1" question={question} onClose={onClose} />);
  await wait();
};
const input = () => screen.getByLabelText('Your message');
const write = async (text: string) => {
  fireEvent.change(input(), { target: { value: text } });
  fireEvent.keyDown(input(), { key: 'Enter' });
  await wait();
};
const sent = () => calls.filter(({ call }) => call === 'POST /chat/messages');

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  resetWakeState();
  calls.length = 0;
  api = {
    'GET /status': () =>
      Response.json({ status: 'ok', checks: { database: 'ok', redis: 'disabled' } }),
    'POST /chat': () => Response.json(look, { status: 201 }),
    'GET /chat/messages': () => Response.json({ status: 'open', messages: [] }),
    'POST /chat/messages': () => Response.json({ status: 'open', message: message() }),
  };
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const call = `${init.method ?? 'GET'} ${url.replace('/api/v1', '')}`;
    calls.push({
      call,
      body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined,
      token: new Headers(init.headers).get('Authorization'),
    });
    return api[call]?.(init);
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('a person from the team', () => {
  it('appears in the chat, and no answer of the agent is expected then', async () => {
    await open();
    await write('Do you sell bikes?');
    const team = message({ role: 'team', text: 'Yes, from May.', outcome: null, sources: [] });
    const chat = { status: 'open', agentPaused: true, messages: [message(), team] };
    api['GET /chat/messages'] = () => Response.json(chat);
    await wait(15_000);
    expect(screen.getByText('Yes, from May.')).toBeVisible();
    // Only what the page does not know yet is added.
    expect(screen.getAllByText('It costs 30 taka.')).toHaveLength(1);
    expect(screen.getByText(/A person from the team reads this chat/)).toBeVisible();

    api['POST /chat/messages'] = () => Response.json({ status: 'needs_human', message: null });
    await write('Great');
    expect(screen.getByText('Great')).toBeVisible();
    await wait(5_000);
    expect(screen.getAllByText('Yes, from May.')).toHaveLength(1);
  });

  it('is not looked for before the first message, or in a chat that was forgotten', async () => {
    const looks = () => calls.filter(({ call }) => call === 'GET /chat/messages').length;
    await open();
    await wait(60_000);
    expect(looks()).toBe(0);
    await write('Hello');
    await wait(40 * 60_000);
    const before = looks();
    expect(before).toBeGreaterThan(100);
    await wait(60_000);
    expect(looks()).toBe(before);
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    await wait();
    expect(looks()).toBe(before + 1);
  });
});

describe('opening', () => {
  it('shows the look of the business and tells the API where it is', async () => {
    await open();
    expect(screen.getByRole('heading', { name: 'Ask us' })).toBeVisible();
    expect(screen.getByText('Hello! Ask me about tea.')).toBeVisible();
    expect(input()).toHaveFocus();
    expect(calls[1]).toMatchObject({
      call: 'POST /chat',
      body: { key: 'w_1', website: location.origin, timeZone: expect.any(String) as string },
    });
  });

  it('starts with a suggested question and does not send it', async () => {
    await open(undefined, 'Do you deliver?');
    expect(input()).toHaveValue('Do you deliver?');
    const suggest = (question: unknown, source: Window | null) =>
      fireEvent(
        window,
        new MessageEvent('message', { data: { type: 'ai-support-agent:ask', question }, source }),
      );
    suggest('From somewhere else', null);
    suggest(7, window);
    expect(input()).toHaveValue('Do you deliver?');
    suggest('Do you wrap gifts?', window);
    expect(input()).toHaveValue('Do you wrap gifts?');
    expect(sent()).toEqual([]);
  });

  it('waits for a sleeping server', async () => {
    const awake = api['GET /status'];
    api['GET /status'] = () => Promise.reject(new TypeError('asleep'));
    await open();
    await wait(CHAT_SLOW_AFTER_MS);
    expect(screen.getByText(/runs on a free server/)).toBeVisible();
    expect(screen.getByText(/assistant is waking up/)).toBeVisible();
    expect(screen.getByText('1')).toBeVisible();
    await wait(3_000);
    expect(screen.getByText('4')).toBeVisible();
    if (awake) api['GET /status'] = awake;
    await wait(RETRY_EVERY_MS);
    expect(input()).toBeVisible();
  });

  it('shows why it cannot open and can try again', async () => {
    const works = api['POST /chat'];
    api['POST /chat'] = refusal(403, 'This chat may not be used on this website.');
    await open();
    expect(screen.getByRole('alert')).toHaveTextContent('may not be used on this website');
    if (works) api['POST /chat'] = works;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await wait();
    expect(input()).toBeVisible();
  });

  it('continues the earlier chat, and starts a new one on request', async () => {
    localStorage.setItem('chat:w_1', 'old-token');
    api['GET /chat/messages'] = () =>
      Response.json({ status: 'open', messages: [message({ text: 'An earlier answer' })] });
    await open();
    expect(screen.getByText('An earlier answer')).toBeVisible();
    await write('And now?');
    expect(sent()[0]?.token).toBe('Bearer old-token');

    fireEvent.click(screen.getByRole('button', { name: 'Start a new chat' }));
    await wait();
    expect(screen.queryByText('An earlier answer')).toBeNull();
    await write('Hello');
    expect(sent()[1]?.token).toBe('Bearer new-token');
  });

  it('starts a new chat when the earlier one has ended', async () => {
    localStorage.setItem('chat:w_1', 'old-token');
    api['GET /chat/messages'] = refusal(401, 'This chat has ended.');
    await open();
    await write('Hello');
    expect(sent()[0]?.token).toBe('Bearer new-token');
  });
});

describe('asking', () => {
  it('shows the answer with the quote behind it', async () => {
    let answer: (response: Response) => void = () => undefined;
    api['POST /chat/messages'] = () => new Promise((resolve) => (answer = resolve));
    await open();
    await write('  What does tea cost? ');
    expect(sent()[0]?.body).toEqual({ text: 'What does tea cost?' });
    expect(input()).toHaveValue('');
    expect(screen.getByText('The assistant is writing')).toBeInTheDocument();
    // A second message has to wait.
    await write('Hurry');
    expect(sent()).toHaveLength(1);
    expect(input()).toHaveValue('Hurry');

    answer(Response.json({ status: 'open', message: message() }));
    await wait();
    expect(screen.queryByText('The assistant is writing')).toBeNull();
    const source = screen.getByText('menu.pdf, page 2').closest('details');
    expect(within(source as HTMLElement).getByText('Green tea, 30 taka').tagName).toBe('MARK');
  });

  it('does not send while a word is being put together, or with shift', async () => {
    await open();
    fireEvent.change(input(), { target: { value: 'চা' } });
    fireEvent.keyDown(input(), { key: 'Enter', isComposing: true });
    fireEvent.keyDown(input(), { key: 'Enter', shiftKey: true });
    await wait();
    expect(sent()).toHaveLength(0);
  });

  it('keeps a message that could not be sent and sends it again', async () => {
    const works = api['POST /chat/messages'];
    api['POST /chat/messages'] = refusal(429, 'Too many attempts. Please try again later.');
    await open();
    await write('What does tea cost?');
    expect(screen.getByRole('alert')).toHaveTextContent('Too many attempts');
    if (works) api['POST /chat/messages'] = works;
    fireEvent.click(screen.getByRole('button', { name: 'Send again' }));
    await wait();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getAllByText('What does tea cost?')).toHaveLength(1);
    expect(screen.getByText('It costs 30 taka.')).toBeVisible();
  });

  it('shows text of a customer or model only as text', async () => {
    api['POST /chat/messages'] = () =>
      Response.json({ status: 'open', message: message({ text: '<img src=x onerror=alert(1)>' }) });
    await open();
    await write('<b>hi</b>');
    expect(screen.getByText('<b>hi</b>')).toBeVisible();
    expect(document.querySelector('img')).toBeNull();
  });
});

describe('forms', () => {
  const contact = () => screen.getByLabelText('Email or phone number');
  const type = (field: HTMLElement, value: string) =>
    fireEvent.change(field, { target: { value } });
  const press = async (name: string) => {
    fireEvent.click(screen.getByRole('button', { name }));
    await wait();
  };
  const formMessage =
    (form: ChatMessage['form'], text = 'Enter it below.') =>
    () =>
      Response.json({
        status: 'open',
        message: message({ text, form, outcome: 'conversation', sources: [] }),
      });

  it('checks an order, and shows a refusal without losing what was typed', async () => {
    api['POST /chat/messages'] = formMessage({ type: 'order', value: 'DT-1002' });
    api['POST /chat/order'] = refusal(404, 'No order matches this.');
    await open();
    await write('Where is my order DT-1002?');
    expect(screen.getByLabelText('Order number')).toHaveValue('DT-1002');
    type(contact(), 'me@example.com');
    await press('Check the order');
    expect(screen.getByRole('alert')).toHaveTextContent('No order matches this.');
    expect(contact()).toHaveValue('me@example.com');

    api['POST /chat/order'] = () =>
      Response.json({ status: 'open', message: message({ text: 'It is on the way.' }) });
    await press('Check the order');
    expect(calls.at(-1)?.body).toEqual({ orderNumber: 'DT-1002', contact: 'me@example.com' });
    expect(screen.getByText('It is on the way.')).toBeVisible();
    expect(screen.queryByLabelText('Order number')).toBeNull();
    // What proves the order is not repeated in the chat.
    expect(document.body).not.toHaveTextContent('me@example.com');
  });

  it('sends a ticket in the language of the chat', async () => {
    api['POST /chat/messages'] = formMessage({ type: 'ticket', value: 'কাপ ভাঙা' }, 'নিচে লিখুন।');
    api['POST /chat/ticket'] = () =>
      Response.json(
        {
          error: {
            code: 'invalid_input',
            message: 'Some fields need attention.',
            fields: { contact: 'Enter a full email or phone number.' },
          },
        },
        { status: 400 },
      );
    await open();
    await write('কাপ ভাঙা');
    await press('টিমের কাছে পাঠান');
    expect(calls.at(-1)?.body).toEqual({ message: 'কাপ ভাঙা', contact: '' });
    expect(screen.getByLabelText('ইমেইল বা ফোন নম্বর')).toHaveAccessibleDescription(
      'Enter a full email or phone number.',
    );
  });

  it('takes an order with the total of the shop, and shows a price that changed', async () => {
    const shop: Shop = {
      takesOrders: true,
      deliveryAreas: [
        { name: 'Dhaka', priceTaka: 60 },
        { name: 'Elsewhere', priceTaka: 120 },
      ],
      freeDeliveryFrom: 1000,
      products: [
        { id: 'p1', name: 'Green tea', priceTaka: 350, inStock: true },
        { id: 'p2', name: 'Clay mug', priceTaka: 500, inStock: true },
      ],
    };
    const value = JSON.stringify([{ productId: 'p1', quantity: 2 }]);
    api['POST /chat/messages'] = formMessage({ type: 'purchase', value });
    api['GET /chat/shop'] = () => Response.json(shop);
    await open();
    await write('2 green tea please');
    expect(screen.getByText('760 taka')).toBeVisible();
    fireEvent.click(screen.getByLabelText(/Elsewhere/));
    expect(screen.getByText('820 taka')).toBeVisible();
    await press('One more: Green tea');
    // From 1,000 taka the delivery is free.
    expect(screen.getAllByText('1,050 taka')).toHaveLength(2);
    await press('One less: Green tea');

    type(screen.getByLabelText('Your name'), 'Mita');
    type(screen.getByLabelText('Phone number'), '01000002001');
    type(screen.getByLabelText('Full address'), 'House 1, Road 2');
    api['POST /chat/purchase'] = () => {
      shop.products[0]!.priceTaka = 360;
      const error = { code: 'order_changed', message: 'A price has changed.' };
      return Response.json({ error }, { status: 409 });
    };
    await press('Send the order');
    expect(screen.getByRole('alert')).toHaveTextContent('A price has changed.');
    expect(screen.getByText('840 taka')).toBeVisible();
    expect(screen.getByLabelText('Full address')).toHaveValue('House 1, Road 2');

    api['POST /chat/purchase'] = () =>
      Response.json({ status: 'open', message: message({ text: 'Its number is W-1001.' }) });
    await press('Send the order');
    expect(calls.at(-1)?.body).toEqual({
      items: [{ productId: 'p1', quantity: 2 }],
      area: 'Elsewhere',
      name: 'Mita',
      phone: '01000002001',
      address: 'House 1, Road 2',
      totalTaka: 840,
    });
    expect(screen.getByText('Its number is W-1001.')).toBeVisible();
    expect(screen.getByText('I order 2 x Green tea.')).toBeVisible();
    expect(document.body).not.toHaveTextContent('01000002001');
  });

  it('shows only the form of the last message', async () => {
    api['POST /chat/messages'] = formMessage({ type: 'ticket', value: null });
    await open();
    await write('one');
    await write('two');
    expect(screen.getAllByLabelText('What do you need?')).toHaveLength(1);
  });
});

describe('pictures', () => {
  const photo = new Blob(['small'], { type: 'image/jpeg' });
  const choose = async () => {
    const file = new File(['large'], 'cup.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Picture'), { target: { files: [file] } });
    await wait();
  };
  beforeEach(() => {
    vi.mocked(shrinkPicture).mockReset().mockResolvedValue(photo);
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:1' }));
    URL.revokeObjectURL = () => {};
  });

  it('are sent with a question, and what the AI saw appears', async () => {
    let sentBody: unknown;
    let caption: string | null = null;
    api['POST /chat/pictures'] = (init) => {
      sentBody = init.body;
      caption = new Headers(init.headers).get('X-Caption');
      const question = message({
        role: 'customer',
        text: 'দাম কত?\n[ছবি: মাটির কাপ]',
        outcome: null,
        sources: [],
        picture: true,
      });
      return Response.json({ status: 'open', question, message: message() });
    };
    await open();
    await choose();
    expect(screen.getByAltText('The picture you will send')).toBeVisible();
    expect(screen.getByText(/show nothing private/)).toBeVisible();
    await write('দাম কত?');
    expect(sentBody).toBe(photo);
    expect(decodeURIComponent(caption ?? '')).toBe('দাম কত?');
    expect(screen.getByText(/ছবি: মাটির কাপ/)).toBeVisible();
    expect(screen.getByAltText('Your picture')).toBeVisible();
    expect(screen.queryByAltText('The picture you will send')).toBeNull();
    expect(sent()).toHaveLength(0);
  });

  it('can be sent again after a problem, and removed before', async () => {
    api['POST /chat/pictures'] = refusal(422, 'The picture is too dark.');
    await open();
    await choose();
    fireEvent.click(screen.getByRole('button', { name: 'Remove the picture' }));
    expect(screen.queryByAltText('The picture you will send')).toBeNull();
    await choose();
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await wait();
    expect(screen.getByRole('alert')).toHaveTextContent('The picture is too dark.');
    fireEvent.click(screen.getByRole('button', { name: 'Send again' }));
    await wait();
    expect(calls.filter(({ call }) => call === 'POST /chat/pictures')).toHaveLength(2);
  });

  it('are refused when the browser cannot read them', async () => {
    vi.mocked(shrinkPicture).mockRejectedValue(new Error('no'));
    await open();
    await choose();
    expect(screen.getByRole('alert')).toHaveTextContent('no picture that the browser can read');
  });
});

describe('voice', () => {
  const sound = new Blob(['sound'], { type: 'audio/webm' });
  const cancel = vi.fn();
  const stopLive = vi.fn();
  let words: string | null;
  let say: (words: string) => void;
  const press = async (name: string) => {
    fireEvent.click(screen.getByRole('button', { name }));
    await wait();
  };
  const speak = () => press('Speak instead of typing');
  beforeEach(() => {
    cancel.mockReset();
    stopLive.mockReset();
    vi.mocked(startLiveWords).mockClear();
    localStorage.setItem('chat-voice-language', 'en');
    words = 'চায়ের';
    vi.mocked(startLiveWords).mockImplementation((_stream, _open, onWords) => {
      say = onWords;
      return { finish: () => Promise.resolve(words), cancel: stopLive };
    });
    vi.mocked(startRecording).mockResolvedValue({
      stream: {} as MediaStream,
      readLevel: () => 0.5,
      finish: () => Promise.resolve(sound),
      cancel,
    });
  });

  it('shows each word while the customer speaks, and sends nothing', async () => {
    await open();
    fireEvent.change(input(), { target: { value: 'হ্যালো,' } });
    await speak();
    expect(screen.getByText(/say nothing private/)).toBeVisible();
    act(() => say('চায়ের'));
    expect(input()).toHaveValue('হ্যালো, চায়ের');
    act(() => say('চায়ের দাম'));
    expect(input()).toHaveValue('হ্যালো, চায়ের দাম');
    expect(input()).toHaveAttribute('readonly');
    // The recording cannot be read, so the live words stay.
    words = 'চায়ের দাম কত?';
    api['POST /chat/transcript?language=en'] = refusal(503, 'Voice does not work at the moment.');
    await press('Done');
    expect(input()).toHaveValue('হ্যালো, চায়ের দাম কত?');
    expect(input()).toHaveFocus();
    expect(screen.queryByText('Voice does not work at the moment.')).toBeNull();
    expect(sent()).toEqual([]);
  });

  it.each([
    ['the live words are missing', null],
    ['Bengali comes in Latin letters', 'chayer dam koto'],
    ['the live words miss the last word', 'চায়ের দাম'],
  ])('uses the recording when %s', async (_name, heard) => {
    localStorage.setItem('chat-voice-language', 'bn');
    words = heard;
    api['POST /chat/transcript?language=bn'] = () => Response.json({ text: 'চায়ের দাম কত?' });
    await open();
    await speak();
    await press('Done');
    expect(input()).toHaveValue('চায়ের দাম কত?');
  });

  it('starts again in the other language and remembers it', async () => {
    localStorage.setItem('chat-voice-language', 'bn');
    await open();
    await speak();
    await press('English');
    expect(stopLive).toHaveBeenCalled();
    expect(startLiveWords).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
    expect(localStorage.getItem('chat-voice-language')).toBe('en');
    await press('Delete the recording');
    expect(input()).toHaveValue('');
    expect(input()).not.toHaveAttribute('readonly');
  });

  it('sends a voice message and shows what the AI understood', async () => {
    api['POST /chat/voice-messages?language=en'] = refusal(
      503,
      'Voice does not work at the moment.',
    );
    await open();
    await speak();
    await press('Send voice');
    expect(screen.getByRole('alert')).toHaveTextContent('Voice does not work');

    const question = message({ role: 'customer', text: 'Tea price?', voice: true, sources: [] });
    api['POST /chat/voice-messages?language=en'] = () =>
      Response.json({ status: 'open', message: message(), question });
    await press('Send again');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Tea price?')).toBeVisible();
    expect(screen.getAllByRole('button', { name: 'Play the recording' })).toHaveLength(1);
    expect(screen.getByText('It costs 30 taka.')).toBeVisible();
  });

  it('stops after one minute and turns the microphone off when the chat is hidden', async () => {
    await open();
    await speak();
    await wait(60_100);
    expect(screen.getByRole('status')).toHaveTextContent('One minute is the limit');
    expect(screen.getByRole('timer')).toHaveTextContent('1:00');
    fireEvent(
      window,
      new MessageEvent('message', { data: { type: 'ai-support-agent:hidden' }, source: window }),
    );
    expect(cancel).toHaveBeenCalled();
    expect(input()).toBeVisible();
  });

  it('explains why the microphone does not work', async () => {
    vi.mocked(startRecording).mockRejectedValue(new Error('Allow the microphone.'));
    await open();
    await speak();
    expect(screen.getByRole('alert')).toHaveTextContent('Allow the microphone.');
    expect(input()).toBeVisible();
  });
});

it('closes with the button and with Escape', async () => {
  const onClose = vi.fn();
  await open(onClose);
  fireEvent.click(screen.getByRole('button', { name: 'Close the chat' }));
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(onClose).toHaveBeenCalledTimes(2);
});

it('picks the text color that is easier to read', () => {
  expect(['#c2136b', '#000000', '#1a56db'].map(textOn)).toEqual(Array(3).fill('#ffffff'));
  expect(['#ffee00', '#ffffff', '#58dcd3'].map(textOn)).toEqual(Array(3).fill('#000000'));
});

describe('the rating', () => {
  const star = (name: RegExp) => screen.getByRole('radio', { name });
  beforeEach(() => {
    api['PUT /chat/rating'] = () => new Response(null, { status: 204 });
  });
  const rated = () => calls.filter(({ call }) => call === 'PUT /chat/rating');

  it('waits for an answer, and thanks for a good one', async () => {
    await open();
    expect(screen.queryByText('Did this help you?')).toBeNull();
    await write('How much is tea?');
    fireEvent.click(star(/^5 of 5/));
    await wait();
    expect(rated().map(({ body }) => body)).toEqual([{ stars: 5 }]);
    expect(screen.getByText(/^Thank you!/)).toBeVisible();
  });

  it('asks what went wrong after a poor one', async () => {
    await open();
    await write('How much is tea?');
    fireEvent.click(star(/^2 of 5/));
    await wait();
    fireEvent.change(screen.getByLabelText('What went wrong?'), { target: { value: 'Too slow' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tell the shop' }));
    await wait();
    expect(rated().at(-1)?.body).toEqual({ stars: 2, comment: 'Too slow' });
    expect(screen.queryByLabelText('What went wrong?')).toBeNull();
  });

  it('does not stand between the customer and a form', async () => {
    api['POST /chat/messages'] = () =>
      Response.json({
        status: 'needs_human',
        message: message({ outcome: 'handover', form: { type: 'ticket', value: null } }),
      });
    await open();
    await write('Do you sell bikes?');
    expect(screen.queryByText('Did this help you?')).toBeNull();
  });
});

it('deletes the chat after a second question, and starts a new one', async () => {
  api['DELETE /chat/messages'] = () => new Response(null, { status: 204 });
  await open();
  expect(screen.queryByRole('button', { name: 'Delete this chat' })).toBeNull();
  await write('How much is green tea?');
  fireEvent.click(screen.getByRole('button', { name: 'Delete this chat' }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
  await wait();
  expect(calls.map(({ call }) => call)).toContain('DELETE /chat/messages');
  expect(screen.queryByText('How much is green tea?')).toBeNull();
  expect(input()).toBeVisible();
});
