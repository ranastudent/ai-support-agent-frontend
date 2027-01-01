import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GIVE_UP_AFTER_MS, resetWakeState, RETRY_EVERY_MS } from '../api/wake';
import { COUNTDOWN_SECONDS, GOOD_MORNING_MS, SCENE_AFTER_MS, WakeScene } from './WakeScene';

const fetchMock = vi.fn<typeof fetch>();
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const healthy = () =>
  Response.json({ status: 'ok', checks: { database: 'ok', redis: 'disabled' } });
const answers = () => fetchMock.mockImplementation(() => Promise.resolve(healthy()));
const sleeps = () => fetchMock.mockRejectedValue(new TypeError('asleep'));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', fetchMock);
  resetWakeState();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe('the sleeping cub', () => {
  it('stays away when the server is awake', async () => {
    answers();
    const { container } = render(<WakeScene />);
    await wait(SCENE_AFTER_MS * 2);
    expect(container).toBeEmptyDOMElement();
  });

  it('counts down, says "soon", and wakes up with the server', async () => {
    sleeps();
    const { container } = render(<WakeScene />);
    await wait(SCENE_AFTER_MS);
    expect(screen.getByRole('dialog', { name: /server is asleep/ })).toBeVisible();
    expect(screen.getByText(/free version of Render/)).toBeVisible();
    await wait(10_000);
    expect(screen.getByText('49', { selector: 'strong' })).toBeVisible();
    await wait(COUNTDOWN_SECONDS * 1000);
    expect(screen.getByRole('status')).toHaveTextContent('Server will wake up soon');
    answers();
    await wait(RETRY_EVERY_MS);
    expect(screen.getByRole('status')).toHaveTextContent('Good morning!');
    await wait(GOOD_MORNING_MS);
    expect(container).toBeEmptyDOMElement();
  });

  it('can be made small, and rings again after a failure', async () => {
    sleeps();
    render(<WakeScene />);
    await wait(SCENE_AFTER_MS);
    fireEvent.click(screen.getByRole('button', { name: /Look around/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await wait(GIVE_UP_AFTER_MS);
    answers();
    fireEvent.click(screen.getByRole('button', { name: 'Ring again' }));
    await wait(0);
    expect(screen.queryByRole('button', { name: 'Ring again' })).toBeNull();
  });
});
