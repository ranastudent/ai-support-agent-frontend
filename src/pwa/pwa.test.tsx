import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetWakeState, wakeServer } from '../api/wake';
import { Waking } from '../ui/Waking';
import { AuthContext, type Auth } from '../auth/auth-context';
import { InstallApp } from './InstallApp';
import { prepareApp } from './install';
import { Notifications } from './Notifications';

const online = vi.spyOn(navigator, 'onLine', 'get');
const connect = (connected: boolean) => {
  online.mockReturnValue(connected);
  window.dispatchEvent(new Event(connected ? 'online' : 'offline'));
};

beforeEach(() => void online.mockReturnValue(true));

describe('InstallApp', () => {
  beforeAll(prepareApp);

  it('shows nothing until the browser can install the site, and asks once', async () => {
    render(<InstallApp />);
    expect(screen.queryByRole('button')).toBeNull();

    const prompt = vi.fn(() => Promise.resolve());
    const offer = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt });
    act(() => void window.dispatchEvent(offer));
    expect(offer.defaultPrevented).toBe(true);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Install the app' }));
      await Promise.resolve();
    });
    expect(prompt).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('offers the APK on Android', () => {
    const agent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Linux; Android 16');
    render(<InstallApp />);
    expect(screen.getByRole('link', { name: 'Download the APK' })).toHaveAttribute(
      'href',
      '/download/ai-support-agent.apk',
    );
    agent.mockRestore();
  });
});

describe('Notifications', () => {
  type Current = { endpoint: string; unsubscribe: () => Promise<boolean>; toJSON: () => object };
  let current: Current | null;
  const calls: { method?: string; body: unknown }[] = [];
  let status: number;
  const requestPermission = vi.fn<() => Promise<string>>();
  const pushManager = {
    getSubscription: () => Promise.resolve(current),
    subscribe: () => {
      const keys = { p256dh: 'p', auth: 'a' };
      const endpoint = 'https://fcm.googleapis.com/x';
      current = {
        endpoint,
        unsubscribe: () => {
          current = null;
          return Promise.resolve(true);
        },
        toJSON: () => ({ endpoint, keys, expirationTime: null }),
      };
      return Promise.resolve(current);
    },
  };
  const press = async (name: string) => {
    fireEvent.click(await screen.findByRole('button', { name }));
  };
  const show = () => {
    const auth = { sessionEnded: () => {} } as unknown as Auth;
    render(
      <AuthContext value={auth}>
        <Notifications />
      </AuthContext>,
    );
  };

  beforeEach(() => {
    current = null;
    calls.length = 0;
    status = 204;
    resetWakeState();
    const registration = { pushManager };
    vi.stubGlobal('PushManager', class {});
    vi.stubGlobal('Notification', { requestPermission });
    requestPermission.mockReset().mockResolvedValue('granted');
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        ready: Promise.resolve(registration),
        getRegistration: () => Promise.resolve(registration),
      },
    });
    vi.stubGlobal('fetch', (url: string, { method, body }: RequestInit = {}) => {
      if (url.endsWith('/status'))
        return Promise.resolve(
          Response.json({ status: 'ok', checks: { database: 'ok', redis: 'disabled' } }),
        );
      if (url.endsWith('/auth/refresh')) {
        return Promise.resolve(Response.json({ accessToken: 't' }));
      }
      if (method === undefined || method === 'GET') {
        return Promise.resolve(Response.json({ publicKey: 'key' }));
      }
      calls.push({ method, body: JSON.parse(body as string) });
      return Promise.resolve(
        status === 204
          ? new Response(null, { status })
          : Response.json({ error: { code: 'x', message: 'It broke.' } }, { status }),
      );
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, 'serviceWorker');
  });

  it('turns them on and off for this device', async () => {
    show();
    await press('Turn on notifications');
    await screen.findByText('This device tells you');
    const endpoint = 'https://fcm.googleapis.com/x';
    expect(calls).toEqual([
      { method: 'POST', body: { endpoint, keys: { p256dh: 'p', auth: 'a' } } },
    ]);
    await press('Turn off');
    await screen.findByRole('button', { name: 'Turn on notifications' });
    expect(current).toBeNull();
    expect(calls[1]).toEqual({ method: 'DELETE', body: { endpoint } });
  });

  it('explains what to do when the browser blocks them', async () => {
    requestPermission.mockResolvedValue('denied');
    show();
    await press('Turn on notifications');
    expect(await screen.findByRole('alert')).toHaveTextContent('Your browser blocks them');
    expect(calls).toEqual([]);
  });

  it('stays off when the server refuses', async () => {
    status = 500;
    show();
    await press('Turn on notifications');
    expect(await screen.findByRole('alert')).toHaveTextContent('It broke.');
    expect(current).toBeNull();
    expect(screen.getByRole('button', { name: 'Turn on notifications' })).toBeVisible();
  });
});

describe('without a connection', () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', fetchMock);
    resetWakeState();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('says so in place of the countdown', () => {
    render(<Waking />);
    act(() => connect(false));
    expect(screen.getByText(/You are offline/)).toBeVisible();
    act(() => connect(true));
    expect(screen.getByText(/waking up/)).toBeVisible();
  });

  it('asks the server again as soon as the connection is back, however long that takes', async () => {
    connect(false);
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    let awake = false;
    void wakeServer().then(() => (awake = true));
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(fetchMock).toHaveBeenCalledOnce();

    fetchMock.mockResolvedValue(
      Response.json({ status: 'ok', checks: { database: 'ok', redis: 'ok' } }),
    );
    connect(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(awake).toBe(true);
  });
});
