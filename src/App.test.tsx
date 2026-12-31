import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GIVE_UP_AFTER_MS, resetWakeState, RETRY_EVERY_MS, SLOW_AFTER_MS } from './api/wake';
import { App } from './App';
import { resetGoogle, type GoogleApi } from './auth/google';
import { callAsUser } from './auth/session';

const account = {
  user: {
    id: 'u1',
    email: 'owner@shop.com',
    emailVerified: false,
    hasGoogle: false,
    hasPassword: true,
    name: null,
    role: 'owner',
  },
  business: { id: 'b1', name: 'Dhaka Tea House' },
};
const session = (accessToken: string) => () =>
  Response.json({ accessToken, expiresInSeconds: 900 });
const refusal =
  (status: number, fields?: Record<string, string>, code = 'x') =>
  () =>
    Response.json({ error: { code, message: 'The API said no.', fields } }, { status });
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
  await submitLogin();
};
const submitLogin = async () => {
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
  vi.unstubAllEnvs();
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

describe('an invitation', () => {
  it('shows who invites, and makes a login', async () => {
    const sent: unknown[] = [];
    api['/auth/invitation'] = (init) => {
      sent.push(JSON.parse(init.body as string));
      return Response.json({ businessName: 'Dhaka Tea House', name: 'Rahim', role: 'staff' });
    };
    api['/auth/join'] = (init) => {
      sent.push(JSON.parse(init.body as string));
      return session('token-1')();
    };
    await open('/join#secret');
    expect(screen.getByRole('heading', { name: 'Join Dhaka Tea House' })).toBeVisible();
    fill('Email', 'rahim@shop.com');
    fill('Choose a password', 'long password');
    await press('Join the team');
    expect(sent).toEqual([
      { token: 'secret' },
      { token: 'secret', email: 'rahim@shop.com', password: 'long password' },
    ]);
    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
  });

  it('says so when the link is used or too old', async () => {
    api['/auth/invitation'] = refusal(404);
    await open('/join#old');
    expect(screen.getByRole('heading', { name: 'This link does not work' })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('The API said no.');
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

describe('Google', () => {
  const renderButton = vi.fn<GoogleApi['renderButton']>();
  const initialize = vi.fn<GoogleApi['initialize']>();
  const script = () => document.querySelector('script[src^="https://accounts.google.com/"]');
  /** What Google's script does after the visitor has chosen an account. */
  const choose = async (credential: string) => {
    act(() => initialize.mock.lastCall?.[0].callback({ credential }));
    await wait();
  };
  const loadScript = async () => {
    vi.stubGlobal('google', { accounts: { id: { initialize, renderButton } } });
    script()?.dispatchEvent(new Event('load'));
    await wait();
  };
  const openWithGoogle = async (path: string) => {
    await open(path);
    await loadScript();
  };
  const bodyOf = (init: RequestInit) => JSON.parse(init.body as string) as unknown;

  beforeEach(() => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client');
    api['/auth/google'] = session('token-1');
    api['/auth/google/link'] = () => new Response(null, { status: 204 });
  });

  afterEach(() => {
    script()?.remove();
    resetGoogle();
    vi.clearAllMocks();
  });

  it('is not offered or loaded without a client id', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
    await open('/login');
    expect(script()).toBeNull();
    expect(screen.queryByText('or')).not.toBeInTheDocument();
    await submitLogin();
    expect(screen.queryByText('Email not verified')).not.toBeInTheDocument();
    expect(script()).toBeNull();
  });

  it('is loaded only by pages that show the button, and set up once', async () => {
    await open('/');
    expect(script()).toBeNull();
    cleanup();
    await openWithGoogle('/login');
    fireEvent.click(screen.getByRole('link', { name: 'Create an account' }));
    await wait();
    expect(renderButton).toHaveBeenCalledTimes(2);
    expect(initialize).toHaveBeenCalledTimes(1);
    expect(initialize.mock.lastCall?.[0]).toMatchObject({
      client_id: 'test-client',
      ux_mode: 'popup',
    });
  });

  it('fits the button to the page, within the widths that Google accepts', async () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320);
    await openWithGoogle('/login');
    for (const space of [900, 100]) {
      width.mockReturnValue(space);
      fireEvent(window, new Event('resize'));
    }
    expect(renderButton.mock.calls.map(([, options]) => options.width)).toEqual([320, 400, 200]);
    width.mockRestore();
  });

  it('says so when the browser blocks the script, and leaves the form usable', async () => {
    await open('/login');
    script()?.dispatchEvent(new Event('error'));
    await wait();
    expect(screen.getByText(/Google button could not load/)).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
  });

  it('logs in a returning visitor', async () => {
    let sent: unknown;
    api['/auth/google'] = (init) => {
      sent = bodyOf(init);
      return session('token-1')();
    };
    await openWithGoogle('/login');
    await choose('credential-1');
    expect(sent).toEqual({ credential: 'credential-1' });
    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
  });

  it('wakes a sleeping server before it sends the credential', async () => {
    const awake = api['/status']!;
    api['/status'] = asleep;
    await openWithGoogle('/login');
    await choose('credential-1');
    await wait(SLOW_AFTER_MS);
    expect(screen.getByText(/waking up/)).toBeInTheDocument();
    expect(calls).not.toContain('/auth/google');
    api['/status'] = awake;
    await wait(RETRY_EVERY_MS);
    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
  });

  it('asks a new visitor for the business name and sends the same credential again', async () => {
    const sent: unknown[] = [];
    api['/auth/google'] = (init) => {
      sent.push(bodyOf(init));
      return sent.length === 1
        ? refusal(404, undefined, 'google_account_new')()
        : session('token-1')();
    };
    await openWithGoogle('/signup');
    await choose('credential-1');
    expect(screen.getByLabelText('Business name')).toHaveFocus();
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
    fill('Business name', 'Dhaka Tea House');
    await press('Create account');
    expect(sent).toEqual([
      { credential: 'credential-1' },
      { credential: 'credential-1', businessName: 'Dhaka Tea House' },
    ]);
    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
    expect(JSON.stringify([{ ...localStorage }, { ...sessionStorage }])).not.toContain(
      'credential-1',
    );
  });

  it('returns to the button when the credential has expired', async () => {
    api['/auth/google'] = refusal(404, undefined, 'google_account_new');
    await openWithGoogle('/login');
    await choose('credential-1');
    api['/auth/google'] = refusal(400, undefined, 'google_login_invalid');
    fill('Business name', 'Dhaka Tea House');
    await press('Create account');
    expect(screen.getByRole('alert')).toHaveTextContent('press the Google button again');
    expect(renderButton).toHaveBeenCalledTimes(2);
    api['/auth/google'] = session('token-1');
    await choose('credential-2');
    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
  });

  it('shows why an email with a password cannot log in with Google yet', async () => {
    api['/auth/google'] = refusal(409, undefined, 'email_has_password');
    await openWithGoogle('/login');
    await choose('credential-1');
    expect(screen.getByRole('alert')).toHaveTextContent('The API said no.');
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
  });

  it('connects Google to a password account', async () => {
    let request: RequestInit = {};
    api['/auth/google/link'] = (init) => {
      request = init;
      api['/me'] = () =>
        Response.json({
          ...account,
          user: { ...account.user, emailVerified: true, hasGoogle: true },
        });
      return new Response(null, { status: 204 });
    };
    await logIn();
    await loadScript();
    expect(screen.getByRole('heading', { name: 'Email not verified' })).toBeInTheDocument();
    await choose('credential-1');
    expect(bodyOf(request)).toEqual({ credential: 'credential-1' });
    expect(tokenOf(request)).toBe('Bearer token-1');
    expect(screen.getByText(/your email is verified/)).toBeInTheDocument();
    expect(screen.queryByText('Email not verified')).not.toBeInTheDocument();
  });

  it('keeps the login when connecting is refused', async () => {
    api['/auth/google/link'] = refusal(409, undefined, 'google_email_differs');
    await logIn();
    await loadScript();
    await choose('credential-1');
    expect(screen.getByRole('alert')).toHaveTextContent('The API said no.');
    expect(screen.getByText('Email not verified')).toBeInTheDocument();
  });

  it('goes to the login page when the login has ended before connecting', async () => {
    await logIn();
    await loadScript();
    api['/auth/google/link'] = refusal(401);
    api['/auth/refresh'] = refusal(401);
    await choose('credential-1');
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('does not ask a Google account to connect Google', async () => {
    api['/me'] = () =>
      Response.json({
        ...account,
        user: { ...account.user, emailVerified: true, hasGoogle: true, hasPassword: false },
      });
    await logIn();
    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
    expect(screen.queryByText('Email not verified')).not.toBeInTheDocument();
  });
});
