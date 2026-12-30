import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConversationDetail, ConversationList, WidgetSettings } from '../api/client';
import { resetWakeState } from '../api/wake';
import { App } from '../App';

const account = {
  user: { id: 'u', email: 'a@b.c', emailVerified: true, hasGoogle: true, hasPassword: false },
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
const row = { id: 'c1', channel: 'web', status: 'needs_human', lastMessageAt: at } as const;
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
      createdAt: at,
      handoverReason: null,
    },
    {
      id: 'm2',
      role: 'agent',
      text: 'I am not sure.',
      outcome: 'handover',
      sources: [],
      createdAt: at,
      handoverReason: 'not_in_documents',
    },
  ],
};

type Handler = (init: RequestInit) => Response;
let api: Record<string, Handler>;
const calls: { call: string; body: unknown }[] = [];
const wait = () => act(() => vi.advanceTimersByTimeAsync(0));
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

it('plays the example on the start page without calling the server', async () => {
  localStorage.clear();
  await open('/');
  await act(() => vi.advanceTimersByTimeAsync(1000));
  const sheet = screen.getByRole('article', { name: 'Document: Shop policy' });
  expect(within(sheet).getByText(/return shoes within 14 days/).tagName).toBe('MARK');
  fireEvent.click(screen.getByRole('button', { name: 'Do you repair bags?' }));
  await act(() => vi.advanceTimersByTimeAsync(1000));
  expect(sheet.querySelector('mark')).toBeNull();
  expect(screen.getByText(/passed your question to the team/)).toBeVisible();
  expect(calls.map(({ call }) => call)).toEqual(['GET /status']);
});
