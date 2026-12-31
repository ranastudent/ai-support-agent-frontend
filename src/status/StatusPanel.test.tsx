import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GIVE_UP_AFTER_MS, RETRY_EVERY_MS, SLOW_AFTER_MS } from '../api/wake';
import { StatusPanel } from './StatusPanel';

const healthy = { status: 'ok', checks: { database: 'ok', redis: 'disabled' } };
const degraded = { status: 'degraded', checks: { database: 'down', redis: 'disabled' } };

const fetchMock = vi.fn<typeof fetch>();
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe('StatusPanel', () => {
  it('shows each service when everything works', async () => {
    fetchMock.mockResolvedValue(Response.json(healthy));
    render(<StatusPanel />);
    expect(screen.getByRole('status')).toHaveTextContent('Checking the server');
    await wait(0);
    expect(screen.getByRole('status')).toHaveTextContent('Everything is working');
    expect(screen.getByText('Not in use yet')).toBeInTheDocument();
  });

  it('says so when the database is down', async () => {
    fetchMock.mockResolvedValue(Response.json(degraded, { status: 503 }));
    render(<StatusPanel />);
    await wait(0);
    expect(screen.getByRole('status')).toHaveTextContent('something it needs is down');
    expect(screen.getByText('Not reachable')).toBeInTheDocument();
  });

  it('explains a slow start and recovers when the server wakes up', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    fetchMock.mockResolvedValueOnce(Response.json(healthy));
    render(<StatusPanel />);
    await wait(SLOW_AFTER_MS);
    expect(screen.getByRole('status')).toHaveTextContent(/^4sec.*waking up/);
    await act(() => vi.advanceTimersByTimeAsync(3_000));
    expect(screen.getByRole('status')).toHaveTextContent(/^7sec/);
    await wait(RETRY_EVERY_MS);
    expect(screen.getByRole('status')).toHaveTextContent('Everything is working');
  });

  it('gives up after a while and lets the visitor try again', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    render(<StatusPanel />);
    await wait(GIVE_UP_AFTER_MS);
    expect(screen.getByRole('status')).toHaveTextContent('did not answer');

    const calls = fetchMock.mock.calls.length;
    await wait(RETRY_EVERY_MS * 2);
    expect(fetchMock).toHaveBeenCalledTimes(calls);

    fetchMock.mockResolvedValue(Response.json(healthy));
    fireEvent.click(screen.getByRole('button', { name: 'Check again' }));
    await wait(0);
    expect(screen.getByRole('status')).toHaveTextContent('Everything is working');
  });

  it('does not treat an unknown answer as healthy', async () => {
    fetchMock.mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }));
    render(<StatusPanel />);
    await wait(SLOW_AFTER_MS);
    expect(screen.getByRole('status')).toHaveTextContent('waking up');
  });
});
