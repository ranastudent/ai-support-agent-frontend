import { useSyncExternalStore } from 'react';
import './theme-switch.css';

const subscribe = (changed: () => void) => {
  document.addEventListener('themechange', changed);
  return () => document.removeEventListener('themechange', changed);
};

export const useIsDark = () =>
  useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === 'dark');

/** `boot.js` listens for clicks on it, because it also works on pages without React. */
export function ThemeSwitch() {
  return (
    <button
      type="button"
      role="switch"
      className="theme-switch"
      aria-label="Dark theme"
      aria-checked={useIsDark()}
      data-theme-switch
    >
      <i />
    </button>
  );
}
