import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GIVE_UP_AFTER_MS, resetWakeState, RETRY_EVERY_MS, SLOW_AFTER_MS } from './api/wake';
import { App } from './App';
import { callAsUser } from './auth/session';

const account = {
  user: { id: 'u1', email: 'owner@shop.com' },
  business: { id: 'b1', name: 'Dhaka Tea House' },
};
const session = (accessToken: string) => () =>
  Response.json({ accessToken, expiresInSeconds: 900 });
const refusal = (status: number, fields?: Record<string, string>) => () =>
  Response.json({ error: { code: 'x', message: 'The API said no.', fields } }, { status });
const asleep = () => {
  throw new TypeError('Failed to fetch');
};

type Handler = (init: RequestInit) => Response;
let api: Record<string, Handler>;
const calls: string[] = [];

const tokenOf = (init: RequestInit) => new Headers(init.headers).get('Authorization');
const wait = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
const open = async (path: string) => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  await wait();
};
const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = async (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }));
  await wait();
};
const logIn = async () => {
  await open('/login');
  fill('Email', 'owner@shop.com');
  fill('Password', 'long password');
  await press('Log in');
};

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  resetWakeState();
  calls.length = 0;
  api = {
    '/status': () => Response.json({ status: 'ok', checks: { database: 'ok', redis: 'disabled' } }),
    '/auth/login': session('token-1'),
    '/auth/signup': session('token-1'),
    '/auth/refresh': session('token-2'),
    '/auth/logout': () => new Response(null, { status: 204 }),
    '/me': () => Response.json(account),
  };
  vi.stubGlobal('fetch', (url: string, init: RequestInit = {}) => {
    const path = url.replace('/api/v1', '');
    calls.push(path);
    return new Promise((resolve) => resolve(api[path]?.(init)));
  });
});

afterEach(async () => {
  // The access token is kept in memory, so end each test logged out.
  api['/auth/logout'] = () => new Response(null, { status: 204 });
  const button = screen.queryByRole('button', { name: 'Log out' });
  if (button) await press('Log out');
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('signup', () => {
  it('creates the account and opens the dashboard', async () => {
    let sent: unknown;
    api['/auth/signup'] = (init) => {
      sent = JSON.parse(init.body as string);
      return session('token-1')();
    };
    await open('/signup');
    fill('Business name', 'Dhaka Tea House');
    fill('Email', 'owner@shop.com');
    fill('Password', 'long password');
    await press('Create account');
    expect(sent).toEqual({
      businessName: 'Dhaka Tea House',
      email: 'owner@shop.com',
      password: 'long password',
    });
    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
    expect(screen.getByText('Dhaka Tea House')).toBeInTheDocument();
  });

  it('shows a problem next to its field and keeps what was typed', async () => {
    api['/auth/signup'] = refusal(400, { password: 'Use at least 10 characters.' });
    await open('/signup');
    fill('Email', 'owner@shop.com');
    await press('Create account');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      'Use at least 10 characters.',
    );
    expect(screen.getByLabelText('Password')).toHaveFocus();
    expect(screen.getByLabelText('Email')).toHaveValue('owner@shop.com');
  });
});

describe('login', () => {
  it('shows the message of the API when the login is wrong', async () => {
    api['/auth/login'] = refusal(401);
    await logIn();
    expect(screen.getByRole('alert')).toHaveTextContent('The API said no.');
  });

  it('waits for a sleeping server and then finishes by itself', async () => {
    const awake = api['/status']!;
    api['/status'] = asleep;
    await logIn();
    await wait(SLOW_AFTER_MS);
    expect(screen.getByText(/waking up/)).toBeInTheDocument();
    expect(calls).not.toContain('/auth/login');
    api['/status'] = awake;
    await wait(RETRY_EVERY_MS);
    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
    expect(calls.filter((path) => path === '/auth/login')).toHaveLength(1);
  });

  it('gives up when the server never wakes', async () => {
    api['/status'] = asleep;
    await logIn();
    await wait(GIVE_UP_AFTER_MS + RETRY_EVERY_MS);
    expect(screen.getByRole('alert')).toHaveTextContent('did not answer');
    expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument();
  });
});

describe('dashboard access', () => {
  it('sends a visitor to the login page without calling the API for a session', async () => {
    await open('/dashboard');
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(calls).not.toContain('/auth/refresh');
  });

  it('continues an earlier login after a page reload', async () => {
    localStorage.setItem('logged-in', '1');
    await open('/dashboard');
    expect(screen.getByText('owner@shop.com')).toBeInTheDocument();
  });

  it('asks for a login when the earlier one has ended', async () => {
    localStorage.setItem('logged-in', '1');
    api['/auth/refresh'] = refusal(401);
    await open('/dashboard');
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(localStorage.getItem('logged-in')).toBeNull();
  });

  it('does not log out when the server cannot be reached', async () => {
    localStorage.setItem('logged-in', '1');
    api['/auth/refresh'] = asleep;
    await open('/dashboard');
    expect(screen.getByText('The server did not answer.')).toBeInTheDocument();
    api['/auth/refresh'] = session('token-2');
    await press('Try again');
    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
  });

  it('renews an expired access token once, also for calls made together', async () => {
    await logIn();
    api['/me'] = (init) =>
      tokenOf(init) === 'Bearer token-2' ? Response.json(account) : refusal(401)();
    calls.length = 0;
    const both = Promise.all([callAsUser('/me'), callAsUser('/me')]);
    await wait();
    expect(await both).toEqual([account, account]);
    expect(calls.filter((path) => path === '/auth/refresh')).toHaveLength(1);
  });
});

describe('logout', () => {
  it('returns to the login page', async () => {
    await logIn();
    await press('Log out');
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(localStorage.getItem('logged-in')).toBeNull();
  });

  it('says so when the server did not hear it', async () => {
    await logIn();
    api['/auth/logout'] = asleep;
    await press('Log out');
    expect(screen.getByRole('alert')).toHaveTextContent('You are still logged in');
  });

  it('follows a logout in another tab', async () => {
    await logIn();
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'logged-in', newValue: null }));
    });
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });
});
