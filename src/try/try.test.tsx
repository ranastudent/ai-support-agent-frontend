import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';
import { DEMO_KEY } from './demo-shop';
import { TryChat } from './TryChat';

const pages = import.meta.glob<string>('/shop.html', {
  query: '?raw',
  import: 'default',
  eager: true,
});

it('uses the same key as the demo shop', () => {
  expect(pages['/shop.html']).toContain(`data-key="${DEMO_KEY}"`);
});

it('opens the chat with the question that was picked, and closes it again', () => {
  render(<TryChat />, { wrapper: MemoryRouter });
  expect(screen.queryByTitle('Chat with the demo shop')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Do you sell coffee beans?' }));
  const frame = screen.getByTitle<HTMLIFrameElement>('Chat with the demo shop');
  const values = new URL(frame.src).searchParams;
  expect(values.get('key')).toBe(DEMO_KEY);
  expect(values.get('ask')).toBe('Do you sell coffee beans?');
  fireEvent(
    window,
    new MessageEvent('message', { data: 'ai-support-agent:close', source: frame.contentWindow }),
  );
  expect(screen.getByRole('button', { name: 'Start the chat' })).toBeVisible();
});
