import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetWakeState, wakeServer } from '../api/wake';
import { Waking } from '../ui/Waking';
import { InstallApp } from './InstallApp';
import { prepareApp } from './install';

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
