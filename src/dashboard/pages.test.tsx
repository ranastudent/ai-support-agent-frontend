import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  ChannelInfo,
  ConversationDetail,
  ConversationList,
  OrderInfo,
  Report,
  Shop,
  Team,
  Teaching,
  TicketList,
  Usage,
  WidgetSettings,
} from '../api/client';
import { resetWakeState } from '../api/wake';
import { App } from '../App';

const account = {
  user: {
    id: 'u',
    email: 'a@b.c',
    emailVerified: true,
    hasGoogle: true,
    hasPassword: false,
    name: null,
    role: 'owner',
  },
  business: { id: 'b', name: 'Dhaka Tea House' },
};
const settings: WidgetSettings = {
  publicKey: 'w_1',
  title: 'Ask us',
  welcomeMessage: 'Hello!',
  color: '#c2136b',
  allowedOrigins: [],
};
const at = '2026-12-30T10:00:00.000Z';
const row = {
  id: 'c1',
  channel: 'web',
  status: 'needs_human',
  agentPaused: false,
  rating: null,
  ratingComment: null,
  lastMessageAt: at,
} as const;
const inbox = (changes: Partial<ConversationList> = {}): ConversationList => ({
  conversations: [{ ...row, createdAt: at, preview: 'Do you sell bikes?' }],
  needsHuman: 1,
  hasMore: false,
  ...changes,
});
const detail: ConversationDetail = {
  ...row,
  createdAt: at,
  messages: [
    {
      id: 'm1',
      role: 'customer',
      text: 'Do you sell bikes?',
      outcome: null,
      sources: [],
      voice: false,
      picture: false,
      createdAt: at,
      form: null,
      model: null,
      latencyMs: null,
      inputTokens: null,
      outputTokens: null,
      tools: [],
      handoverReason: null,
    },
    {
      id: 'm2',
      role: 'agent',
      text: 'I am not sure.',
      outcome: 'handover',
      sources: [],
      voice: false,
      picture: false,
      createdAt: at,
      form: { type: 'ticket', value: null },
      model: 'gemini',
      latencyMs: 1500,
      inputTokens: 3000,
      outputTokens: 80,
      tools: [
        { name: 'submit_answer', problem: 'No source' },
        { name: 'hand_over', problem: null },
      ],
      handoverReason: 'not_in_documents',
    },
  ],
};

const ticket = {
  id: 't1',
  reference: '7F3A2B1C',
  conversationId: 'c1',
  message: 'The cup is broken',
  contact: '+880 1000-009999',
  status: 'open',
  createdAt: at,
} as const;
const tickets: TicketList = { tickets: [ticket], open: 1, hasMore: false };
const order: OrderInfo = {
  id: 'o1',
  number: 'DT-1002',
  customerName: 'Tanvir (demo)',
  email: 'tanvir@example.com',
  phone: '01000001002',
  status: 'shipped',
  items: '2 x green tea',
  totalTaka: 900,
  address: null,
  deliveryTaka: null,
  createdAt: at,
  expectedOn: '2027-01-03',
};
const usage: Usage = {
  today: { answers: 30, limit: 100 },
  days: ['2026-12-29', '2026-12-30'].map((date, index) => ({
    date,
    answers: index * 30,
    aiRequests: index * 40,
    inputTokens: index * 1000,
    outputTokens: 0,
  })),
  replies: { answered: 20, conversation: 5, handover: 5, medianMs: 1840 },
};

type Handler = (init: RequestInit) => Response;
let api: Record<string, Handler>;
const calls: { call: string; body: unknown }[] = [];
const wait = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
const open = async (path: string) => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  await wait();
};
const press = async (name: string | RegExp) => {
  fireEvent.click(screen.getByRole('button', { name }));
  await wait();
};

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.setItem('logged-in', '1');
  resetWakeState();
  calls.length = 0;
  api = {
    'GET /status': () =>
      Response.json({ status: 'ok', checks: { database: 'ok', redis: 'disabled' } }),
    'POST /auth/refresh': () => Response.json({ accessToken: 'token', expiresInSeconds: 900 }),
    'GET /me': () => Response.json(account),
    'GET /documents': () => Response.json({ documents: [{ status: 'ready' }] }),
    'GET /widget-settings': () => Response.json(settings),
    'PUT /widget-settings': (init) =>
      Response.json({ ...settings, ...(JSON.parse(init.body as string) as object) }),
    'GET /conversations?': () => Response.json(inbox()),
    'GET /conversations': () => Response.json(inbox()),
    'GET /conversations/c1': () => Response.json(detail),
    'GET /tickets': () => Response.json(tickets),
    'GET /tickets?status=open': () => Response.json(tickets),
    'PATCH /tickets/t1': () => new Response(null, { status: 204 }),
    'GET /orders': () => Response.json({ orders: [order] }),
    'GET /usage': () => Response.json(usage),
    'PATCH /conversations/c1': () => new Response(null, { status: 204 }),
  };
  vi.stubGlobal('fetch', (url: string, init: RequestInit = {}) => {
    const call = `${init.method ?? 'GET'} ${url.replace('/api/v1', '')}`;
    const body: unknown = typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
    calls.push({ call, body });
    return new Promise((resolve) => resolve(api[call]?.(init)));
  });
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('sums up documents and conversations on the overview', async () => {
  await open('/dashboard');
  expect(screen.getByText('The agent answers from 1 document.')).toBeVisible();
  expect(screen.getByText('1 conversation needs a person.')).toBeVisible();
  expect(screen.getByText('1 request waits for you.')).toBeVisible();
  expect(screen.getByText('Customers can check 1 order in the chat.')).toBeVisible();
});

describe('chat widget page', () => {
  it('shows the code for the website and a link to the test page', async () => {
    await open('/dashboard/widget');
    expect(
      screen.getByText(
        /<script async src="http.*\/embed\.js" data-key="w_1" data-color="#c2136b">/,
      ),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Try it on a test page' })).toHaveAttribute(
      'href',
      '/try.html?key=w_1&color=%23c2136b',
    );
  });

  it('previews and saves changes', async () => {
    await open('/dashboard/widget');
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Help' } });
    const websites = screen.getByLabelText('Websites that may show the chat');
    fireEvent.change(websites, { target: { value: 'https://a.com\n\n https://b.com' } });
    const preview = screen.getByRole('region', { name: 'Preview' });
    expect(within(preview).getByRole('heading', { name: 'Help' })).toBeVisible();
    await press('Save');
    expect(calls.at(-1)?.body).toEqual({
      title: 'Help',
      welcomeMessage: 'Hello!',
      color: '#c2136b',
      allowedOrigins: ['https://a.com', 'https://b.com'],
    });
    expect(screen.getByText(/^Saved/)).toBeVisible();
  });

  it('shows a refused website next to its field', async () => {
    api['PUT /widget-settings'] = () =>
      Response.json(
        {
          error: {
            code: 'invalid_input',
            message: 'Some fields need attention.',
            fields: { 'allowedOrigins.0': 'Write each website with https://' },
          },
        },
        { status: 400 },
      );
    await open('/dashboard/widget');
    await press('Save');
    expect(screen.getByLabelText('Websites that may show the chat')).toHaveAccessibleDescription(
      'Write each website with https://',
    );
  });
});

describe('conversations page', () => {
  it('opens a conversation and explains why it needs a person', async () => {
    await open('/dashboard/conversations');
    fireEvent.click(screen.getByRole('link', { name: /Do you sell bikes/ }));
    await wait();
    expect(screen.getByText(/Not in your documents/)).toBeVisible();
    expect(screen.getByText('Handover, 1 answer refused by checks, gemini, 1.5 s')).toBeVisible();
    // The form belongs to the customer.
    expect(screen.queryByLabelText('What do you need?')).toBeNull();
  });

  it('marks a conversation as done and refreshes the list', async () => {
    await open('/dashboard/conversations/c1');
    api['GET /conversations/c1'] = () => Response.json({ ...detail, status: 'closed' });
    api['GET /conversations?'] = () => Response.json(inbox({ conversations: [], needsHuman: 0 }));
    await press('Mark as done');
    expect(calls.find(({ call }) => call.startsWith('PATCH'))?.body).toEqual({ status: 'closed' });
    expect(screen.getByRole('button', { name: 'Open again' })).toBeVisible();
    expect(screen.queryByRole('link', { name: /Do you sell bikes/ })).toBeNull();
  });

  it('answers the customer, shows what comes back, and calls the agent again', async () => {
    api['POST /conversations/c1/messages'] = () => new Response(null, { status: 204 });
    await open('/dashboard/conversations/c1');
    const first = detail.messages[0]!;
    const team = { ...first, id: 'm3', role: 'team', text: 'Yes, from May.' } as const;
    const paused = { ...detail, agentPaused: true, messages: [...detail.messages, team] };
    api['GET /conversations/c1'] = () => Response.json(paused);
    fireEvent.change(screen.getByLabelText('Your answer'), {
      target: { value: ' Yes, from May. ' },
    });
    await press('Send');
    expect(calls.find(({ call }) => call === 'POST /conversations/c1/messages')?.body).toEqual({
      text: 'Yes, from May.',
    });
    expect(screen.getByLabelText('Your answer')).toHaveValue('');
    expect(screen.getByText('Yes, from May.')).toBeVisible();

    const thanks = { ...first, id: 'm4', text: 'Thank you!' };
    api['GET /conversations/c1'] = () =>
      Response.json({ ...paused, messages: [...paused.messages, thanks] });
    await wait(5_000);
    expect(screen.getByText('Thank you!')).toBeVisible();
    // One failed look for news does not empty the page.
    api['GET /conversations/c1'] = () => new Response(null, { status: 500 });
    await wait(5_000);
    expect(screen.getByText('Thank you!')).toBeVisible();

    await press('Let the agent answer again');
    expect(calls.find(({ call }) => call === 'PATCH /conversations/c1')?.body).toEqual({
      agentPaused: false,
      status: 'open',
    });
  });

  it('keeps the text when the answer cannot be delivered', async () => {
    api['POST /conversations/c1/messages'] = () =>
      Response.json({ error: { code: 'x', message: 'Not delivered.' } }, { status: 502 });
    await open('/dashboard/conversations/c1');
    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: 'Hello' } });
    await press('Send');
    expect(screen.getByRole('alert')).toHaveTextContent('Not delivered.');
    expect(screen.getByLabelText('Your answer')).toHaveValue('Hello');
  });

  it('filters and pages', async () => {
    const next = `before=${encodeURIComponent(at)}`;
    api['GET /conversations?status=closed'] = () => Response.json(inbox({ hasMore: true }));
    api[`GET /conversations?status=closed&${next}`] = () =>
      Response.json(inbox({ conversations: [] }));
    await open('/dashboard/conversations');
    await press('Closed');
    await press('Older');
    expect(screen.getByText('No conversation has this status.')).toBeVisible();
    await press('Newer');
    expect(screen.getByRole('link', { name: /Do you sell bikes/ })).toBeVisible();
  });

  it('says so when the conversation does not exist', async () => {
    api['GET /conversations/c1'] = () =>
      Response.json({ error: { code: 'x', message: 'It does not exist.' } }, { status: 404 });
    await open('/dashboard/conversations/c1');
    expect(screen.getByRole('alert')).toHaveTextContent('It does not exist.');
  });
});

it('lists tickets with a way to reach the customer, and closes one', async () => {
  await open('/dashboard/tickets');
  expect(screen.getByText('The cup is broken')).toBeVisible();
  expect(screen.getByRole('link', { name: ticket.contact })).toHaveAttribute(
    'href',
    'tel:+8801000009999',
  );
  api['GET /tickets?status=open'] = () =>
    Response.json({ tickets: [], open: 0, hasMore: false } satisfies TicketList);
  await press('Mark as done');
  expect(calls.find(({ call }) => call.startsWith('PATCH'))?.body).toEqual({ status: 'closed' });
  expect(screen.getByText(/Nothing is waiting for you/)).toBeVisible();
});

it('adds demo orders to an empty list', async () => {
  api['GET /orders'] = () => Response.json({ orders: [] });
  api['POST /orders/demo'] = () => {
    api['GET /orders'] = () => Response.json({ orders: [order] });
    return Response.json({ orders: [order] }, { status: 201 });
  };
  await open('/dashboard/orders');
  await press('Add demo orders');
  expect(screen.getByText('DT-1002')).toBeVisible();
  expect(screen.getByText('On the way', { selector: '.state' })).toBeVisible();
});

it('moves an order from the chat on', async () => {
  const fresh: OrderInfo = { ...order, status: 'new', email: null, address: 'House 1, Dhaka' };
  api['GET /orders'] = () => Response.json({ orders: [fresh] });
  api['PATCH /orders/o1'] = () => new Response(null, { status: 204 });
  await open('/dashboard/orders');
  expect(screen.getByText('House 1, Dhaka')).toBeVisible();
  expect(screen.getByRole('link', { name: '01000001002' })).toHaveAttribute(
    'href',
    'tel:01000001002',
  );
  await press('Confirm');
  expect(calls).toContainEqual({ call: 'PATCH /orders/o1', body: { status: 'processing' } });
});

describe('products', () => {
  const tea = { id: 'p1', name: 'Green tea', priceTaka: 350, inStock: true };
  const shop: Shop = {
    takesOrders: false,
    deliveryAreas: [],
    freeDeliveryFrom: null,
    products: [tea],
  };
  const fill = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  beforeEach(() => {
    api['GET /shop'] = () => Response.json(shop);
    api['POST /shop/products'] = () => Response.json(tea, { status: 201 });
    api['PUT /shop/products/p1'] = () => new Response(null, { status: 204 });
    api['PUT /shop'] = () => new Response(null, { status: 204 });
  });

  it('are added, and marked as sold out', async () => {
    await open('/dashboard/products');
    fill('Name', 'Clay mug');
    fill('Price in taka', '500');
    await press('Add');
    const mug = { name: 'Clay mug', priceTaka: 500, inStock: true };
    expect(calls).toContainEqual({ call: 'POST /shop/products', body: mug });

    fireEvent.click(screen.getByLabelText('Green tea is in stock'));
    await act(async () => {});
    const soldOut = { name: 'Green tea', priceTaka: 350, inStock: false };
    expect(calls).toContainEqual({ call: 'PUT /shop/products/p1', body: soldOut });
  });

  it('can be ordered once the delivery is known', async () => {
    await open('/dashboard/products');
    fireEvent.click(screen.getByLabelText('Customers can order in the chat'));
    fill('Area 1', 'Inside Dhaka');
    fill('Delivery in taka', '60');
    await press('Save');
    expect(calls).toContainEqual({
      call: 'PUT /shop',
      body: {
        takesOrders: true,
        deliveryAreas: [{ name: 'Inside Dhaka', priceTaka: 60 }],
        freeDeliveryFrom: null,
      },
    });
    expect(screen.getByText('Saved')).toBeVisible();
  });
});

it('shows what is left today, and every number of the chart in a table', async () => {
  await open('/dashboard/usage');
  expect(screen.getByText(/70 of 100 answers are left/)).toBeVisible();
  expect(screen.getByText('20 (67%)')).toBeVisible();
  expect(screen.getByText('1.8 s')).toBeVisible();
  expect(screen.getAllByRole('button', { name: /answers$/ })).toHaveLength(2);
  expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(3);
});

describe('channels', () => {
  const telegram: ChannelInfo = {
    id: 'ch1',
    channel: 'telegram',
    name: 'tea_bot',
    createdAt: at,
    inviteLink: 'https://t.me/tea_bot?start=abc',
    webhook: null,
  };
  const fill = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });

  it('connects a bot and shows its invitation link', async () => {
    let channels: ChannelInfo[] = [];
    api['GET /channels'] = () => Response.json({ channels });
    api['POST /channels/telegram'] = () => {
      channels = [telegram];
      return Response.json(telegram, { status: 201 });
    };
    await open('/dashboard/channels');
    fill('Bot token', '123:secret');
    await press('Connect Telegram');
    expect(calls).toContainEqual({
      call: 'POST /channels/telegram',
      body: { token: '123:secret' },
    });
    expect(screen.getByRole('link', { name: 'Open in Telegram' })).toHaveAttribute(
      'href',
      telegram.inviteLink,
    );
    expect(screen.queryByLabelText('Bot token')).toBeNull();
    expect(screen.getByLabelText('App secret')).toHaveAttribute('type', 'password');
  });

  it('explains keys that are refused', async () => {
    api['GET /channels'] = () => Response.json({ channels: [] });
    api['POST /channels/messenger'] = () =>
      Response.json(
        { error: { code: 'x', message: 'Look again.', fields: { appSecret: 'Paste it.' } } },
        { status: 400 },
      );
    await open('/dashboard/channels');
    await press('Connect Messenger');
    expect(screen.getByLabelText('App secret')).toBeInvalid();
    expect(screen.getByRole('alert')).toHaveTextContent('Look again.');
  });

  it('shows what to enter at Meta, and asks before it disconnects', async () => {
    const webhook = { url: 'https://api.example.com/hook', verifyToken: 'v3rify' };
    const page: ChannelInfo = { ...telegram, channel: 'messenger', inviteLink: null, webhook };
    api['GET /channels'] = () => Response.json({ channels: [page] });
    api['DELETE /channels/ch1'] = () => new Response(null, { status: 204 });
    await open('/dashboard/channels');
    expect(screen.getByText(webhook.url)).toBeVisible();
    expect(screen.getByText(webhook.verifyToken)).toBeVisible();
    await press('Disconnect');
    expect(calls.some(({ call }) => call.startsWith('DELETE'))).toBe(false);
    await press('Yes, disconnect');
    expect(calls.some(({ call }) => call === 'DELETE /channels/ch1')).toBe(true);
  });
});

it('plays the example on the start page without calling the server', async () => {
  localStorage.clear();
  await open('/');
  await act(() => vi.advanceTimersByTimeAsync(1000));
  const sheet = screen.getByRole('article', { name: /^Document: Delivery/ });
  expect(within(sheet).getByText(/130 taka/).tagName).toBe('MARK');
  // The live chat above it offers the same question.
  const saved = within(screen.getByRole('region', { name: 'Real answers, saved' }));
  fireEvent.click(saved.getByRole('button', { name: 'Do you sell coffee beans?' }));
  await act(() => vi.advanceTimersByTimeAsync(1000));
  expect(sheet.querySelector('mark')).toBeNull();
  expect(screen.getByText(/the team will get back to you/)).toBeVisible();
  expect(new Set(calls.map(({ call }) => call))).toEqual(new Set(['GET /status']));
});

it('jumps to a chapter of the guide, with sound and subtitles', async () => {
  localStorage.clear();
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  await open('/');
  await press(/Teach the agent/);
  const video = screen.getByLabelText<HTMLVideoElement>(/^Guide:/);
  expect(video.currentTime).toBe(94.6);
  expect(video.muted).toBe(false);
  expect(video.querySelector('track')).toHaveAttribute('srclang', 'en');
  expect(play).toHaveBeenCalledOnce();
  expect(screen.getByRole('button', { name: /Teach the agent/ })).toHaveAttribute(
    'aria-current',
    'step',
  );
  play.mockRestore();
});

describe('teach page', () => {
  const asked = {
    id: 'q1',
    question: 'Do you wrap gifts?',
    times: 3,
    conversationId: 'c1',
    askedAt: at,
  };
  const taught = {
    id: 't1',
    question: 'Where can I park?',
    answer: 'You can park behind the shop.',
    status: 'pending',
    error: null,
    createdAt: at,
  } as const;
  let state: Teaching;

  beforeEach(() => {
    state = { unanswered: [asked], answers: [taught] };
    api['GET /teaching'] = () => Response.json(state);
  });

  it('turns an open question into an answer', async () => {
    api['POST /teaching/answers'] = () => {
      state = { unanswered: [], answers: [taught] };
      return Response.json(taught, { status: 201 });
    };
    await open('/dashboard/teach');
    expect(screen.getByText('Asked 3 times')).toBeVisible();
    await press('Answer');
    const [answer] = screen.getAllByLabelText('Answer');
    expect(answer).toHaveFocus();
    fireEvent.change(answer!, { target: { value: 'Yes, for 50 taka.' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Teach the agent' })[0]!);
    await wait();
    expect(calls.find(({ call }) => call === 'POST /teaching/answers')?.body).toEqual({
      question: asked.question,
      answer: 'Yes, for 50 taka.',
      unansweredId: 'q1',
    });
    expect(screen.queryByText(asked.question)).toBeNull();
    expect(screen.getByText(/No question is open/)).toBeVisible();
  });

  it('shows when the agent has learned an answer', async () => {
    await open('/dashboard/teach');
    expect(screen.getByText('Waiting')).toBeVisible();
    state = { ...state, answers: [{ ...taught, status: 'ready' }] };
    await wait(4_000);
    expect(screen.getByText('Ready')).toBeVisible();
  });

  it('explains what is wrong with an answer, and keeps the text', async () => {
    api['POST /teaching/answers'] = () =>
      Response.json(
        { error: { code: 'x', message: 'No.', fields: { answer: 'Write a full sentence.' } } },
        { status: 400 },
      );
    await open('/dashboard/teach');
    fireEvent.change(screen.getByLabelText('Answer'), { target: { value: 'Yes' } });
    await press('Teach the agent');
    expect(screen.getByLabelText('Answer')).toBeInvalid();
    expect(screen.getByLabelText('Answer')).toHaveValue('Yes');
    api['POST /teaching/answers'] = () =>
      Response.json({ error: { code: 'x', message: 'Already there.' } }, { status: 409 });
    await press('Teach the agent');
    expect(screen.getByRole('alert')).toHaveTextContent('Already there.');
  });

  it('dismisses a question, and asks before it deletes an answer', async () => {
    api['DELETE /teaching/questions/q1'] = () => new Response(null, { status: 204 });
    api['DELETE /teaching/answers/t1'] = () => new Response(null, { status: 204 });
    await open('/dashboard/teach');
    await press('Not needed');
    await press('Delete the answer to Where can I park?');
    expect(calls.filter(({ call }) => call.startsWith('DELETE'))).toHaveLength(1);
    await press('Yes, delete it');
    expect(calls.some(({ call }) => call === 'DELETE /teaching/answers/t1')).toBe(true);
  });
});

describe('reports page', () => {
  const period = {
    conversations: 8,
    withoutPerson: 6,
    tickets: 1,
    ratings: 2,
    averageRating: 3.5,
  };
  const report: Report = {
    current: period,
    previous: { ...period, conversations: 0, withoutPerson: 0, ratings: 0, averageRating: null },
    stars: [0, 1, 0, 0, 1],
    hours: Array.from({ length: 24 }, (_, hour) => (hour === 20 ? 12 : 0)),
    channels: [{ channel: 'telegram', conversations: 8 }],
    poor: [{ conversationId: 'c1', stars: 2, comment: 'Too slow', ratedAt: at }],
  };
  const path = `/report?${new URLSearchParams({
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  })}`;

  it('shows the numbers, and the chats that went badly', async () => {
    api[`GET ${path}`] = () => Response.json(report);
    await open('/dashboard/reports');
    expect(screen.getByText('75%')).toBeVisible();
    expect(screen.getByText('3.5')).toBeVisible();
    expect(screen.getByRole('button', { name: /: 12 messages$/ })).toBeVisible();
    expect(screen.getByText('Telegram')).toBeVisible();
    const poor = screen.getByText('Too slow').closest('li')!;
    expect(within(poor).getByRole('img', { name: '2 of 5 stars' })).toBeVisible();
    expect(within(poor).getByRole('link')).toHaveAttribute('href', '/dashboard/conversations/c1');
  });

  it('is calm when there is nothing to report', async () => {
    const none = { ...report.previous, tickets: 0 };
    api[`GET ${path}`] = () =>
      Response.json({
        current: none,
        previous: none,
        stars: [0, 0, 0, 0, 0],
        hours: Array(24).fill(0),
        channels: [],
        poor: [],
      });
    await open('/dashboard/reports');
    expect(screen.getByText(/Nobody has rated a chat yet/)).toBeVisible();
    expect(screen.getByText('No messages yet.')).toBeVisible();
    expect(screen.queryByText('Chats to look at')).toBeNull();
  });
});

describe('the data of the business', () => {
  it('is saved as a file', async () => {
    api['GET /business/export'] = () => Response.json({ business: { name: 'Dhaka Tea House' } });
    const names: string[] = [];
    vi.stubGlobal(
      'URL',
      class extends URL {
        static createObjectURL = () => 'blob:x';
        static revokeObjectURL = () => undefined;
      },
    );
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
    await open('/dashboard/account');
    await press('Download my data');
    expect(names).toEqual([expect.stringMatching(/^Dhaka-Tea-House-\d{4}-\d\d-\d\d\.json$/)]);
    click.mockRestore();
  });

  it('is deleted only after the name is typed, and the owner is logged out', async () => {
    api['DELETE /business'] = () => new Response(null, { status: 204 });
    api['POST /auth/logout'] = () => new Response(null, { status: 204 });
    await open('/dashboard/account');
    await press('Delete everything');
    expect(calls.map(({ call }) => call)).not.toContain('DELETE /business');
    fireEvent.change(screen.getByLabelText('Type "Dhaka Tea House" to confirm'), {
      target: { value: 'Dhaka Tea House' },
    });
    await press('Delete everything');
    expect(calls).toContainEqual({
      call: 'DELETE /business',
      body: { businessName: 'Dhaka Tea House' },
    });
    expect(screen.getByText(/everything that belonged to it is deleted/)).toBeVisible();
    expect(localStorage.getItem('logged-in')).toBeNull();
  });

  it('loses one conversation after a second question', async () => {
    api['DELETE /conversations/c1'] = () => new Response(null, { status: 204 });
    await open('/dashboard/conversations/c1');
    await press('Delete this conversation');
    await press('Keep it');
    await press('Delete this conversation');
    expect(calls.map(({ call }) => call)).not.toContain('DELETE /conversations/c1');
    await press('Delete');
    expect(calls.map(({ call }) => call)).toContain('DELETE /conversations/c1');
    expect(screen.queryByText('I am not sure.')).toBeNull();
  });
});

it('has a privacy policy in both languages', async () => {
  localStorage.clear();
  await open('/privacy#delete');
  expect(screen.getByRole('heading', { name: 'How to delete your data' })).toBeVisible();
  await press('বাংলা');
  expect(screen.getByRole('heading', { name: 'কীভাবে আপনার তথ্য মুছবেন' })).toBeVisible();
});

describe('orders from a spreadsheet', () => {
  const result = {
    added: 1,
    changed: 1,
    same: 0,
    leftOut: 1,
    problems: [{ line: 4, message: 'A new order needs a phone number.' }],
    ignoredColumns: ['Colour'],
    sample: [{ 'Order number': 'DT-7', Customer: 'Rahim' }],
  };

  it('are shown first, and saved after a click', async () => {
    api['POST /orders/csv?check=true'] = () => Response.json(result);
    api['POST /orders/csv'] = () => Response.json(result);
    await open('/dashboard/orders');
    fireEvent.click(screen.getByText('Excel or Google Sheets'));
    fireEvent.change(screen.getByLabelText('Choose a CSV file'), {
      target: { files: [new File(['number'], 'january.csv')] },
    });
    await wait();
    const preview = within(screen.getByRole('region', { name: 'What is in january.csv' }));
    expect(preview.getByRole('cell', { name: 'Rahim' })).toBeVisible();
    expect(preview.getByText('A new order needs a phone number.')).toBeVisible();
    expect(calls.map(({ call }) => call)).not.toContain('POST /orders/csv');
    await press('Save 2 rows');
    expect(screen.getByText('Done: 1 added, 1 changed, 1 row left out.')).toBeVisible();
  });

  it('are found by a part of the number, the name or the phone', async () => {
    api['GET /orders?search=017'] = () => Response.json({ orders: [] });
    await open('/dashboard/orders');
    fireEvent.change(screen.getByLabelText('Find an order'), { target: { value: '017 ' } });
    await wait(400);
    expect(screen.getByText('No order matches “017”.')).toBeVisible();
  });
});

describe('team', () => {
  const team: Team = {
    members: [
      { id: 'u', name: null, email: 'a@b.c', role: 'owner', joinedAt: at },
      { id: 'm', name: 'Rahim', email: 'rahim@b.c', role: 'staff', joinedAt: at },
    ],
    invitations: [],
  };
  const logInAs = (role: 'staff' | 'manager') => {
    api['GET /me'] = () =>
      Response.json({ ...account, user: { ...account.user, name: 'Rahim', role } });
  };

  it('gets a link for a new person, a new role, and loses a member', async () => {
    const invitation = { id: 'i', name: 'Karima', role: 'manager', expiresAt: at } as const;
    api['GET /team'] = () => Response.json(team);
    api['POST /team/invitations'] = () => Response.json({ ...invitation, token: 'secret' });
    api['PATCH /team/members/m'] = () => new Response(null, { status: 204 });
    api['DELETE /team/members/m'] = () => new Response(null, { status: 204 });
    await open('/dashboard/team');
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Karima' } });
    fireEvent.click(screen.getByRole('radio', { name: /^Manager/ }));
    api['GET /team'] = () => Response.json({ ...team, invitations: [invitation] });
    await press('Make an invitation link');
    expect(calls).toContainEqual({
      call: 'POST /team/invitations',
      body: { name: 'Karima', role: 'manager' },
    });
    expect(screen.getByText(/\/join#secret$/)).toBeVisible();
    expect(screen.getByText(/^Invited as Manager/)).toBeVisible();

    fireEvent.change(screen.getByLabelText('Role of Rahim'), { target: { value: 'manager' } });
    await wait();
    expect(calls).toContainEqual({ call: 'PATCH /team/members/m', body: { role: 'manager' } });
    await press('Remove Rahim');
    await press('Remove');
    expect(calls.map(({ call }) => call)).toContain('DELETE /team/members/m');
  });

  it('shows support only what the role allows', async () => {
    logInAs('staff');
    await open('/dashboard');
    const links = screen.getAllByRole('link').map((link) => link.textContent);
    expect(links).toEqual(expect.arrayContaining(['Conversations', 'Tickets', 'Orders']));
    for (const name of ['Documents', 'Products', 'Team', 'Your data', 'Add documents'])
      expect(links).not.toContain(name);
    expect(screen.getByText('Rahim, Support')).toBeInTheDocument();
    expect(calls.map(({ call }) => call)).not.toContain('GET /documents');
  });

  it.each([
    ['staff', '/dashboard/products'],
    ['manager', '/dashboard/team'],
  ] as const)('keeps %s out of %s', async (role, path) => {
    logInAs(role);
    await open(path);
    expect(screen.getByRole('heading', { name: 'Not for your role' })).toBeVisible();
  });

  it('gives support no button that deletes a conversation', async () => {
    logInAs('staff');
    await open('/dashboard/conversations/c1');
    expect(screen.getByLabelText('Your answer')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Delete this conversation' })).toBeNull();
  });
});
