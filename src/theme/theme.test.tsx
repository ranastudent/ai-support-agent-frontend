import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { ThemeSwitch } from './ThemeSwitch';

const boot = import.meta.glob('./boot.js')['./boot.js'];
const start = async (address: string, deviceIsDark: boolean) => {
  history.replaceState(null, '', address);
  vi.stubGlobal('matchMedia', () => ({ matches: deviceIsDark, addEventListener: () => {} }));
  vi.resetModules();
  await boot?.();
};
const theme = () => document.documentElement.dataset.theme;

beforeEach(() => localStorage.clear());

it('follows the device until the person chooses', async () => {
  await start('/', true);
  expect(theme()).toBe('dark');
  render(<ThemeSwitch />);
  const control = screen.getByRole('switch', { name: 'Dark theme' });
  expect(control).toBeChecked();
  fireEvent.click(control);
  expect(control).not.toBeChecked();
  expect(theme()).toBe('light');
  expect(localStorage.getItem('theme')).toBe('light');
});

it('keeps what was chosen, but the website around the chat comes first', async () => {
  localStorage.setItem('theme', 'dark');
  await start('/', false);
  expect(theme()).toBe('dark');
  await start('/widget.html?theme=light', true);
  expect(theme()).toBe('light');
});
