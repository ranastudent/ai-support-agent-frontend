/*
 * Chooses light or dark before the first paint. The build puts this script into the head of
 * every page, so nobody sees a flash of the other theme.
 *
 * The order: ?theme= in the address (the website that shows the chat decides), then what the
 * person chose here, then the setting of the device.
 */
(() => {
  const root = document.documentElement;
  const device = window.matchMedia('(prefers-color-scheme: dark)');
  const isTheme = (value) => value === 'light' || value === 'dark';
  const read = () => {
    try {
      return localStorage.getItem('theme');
    } catch {
      return null; // A browser can forbid storage inside a frame.
    }
  };

  const asked = new URLSearchParams(location.search).get('theme');
  let chosen = isTheme(asked) ? asked : read();

  function show() {
    const theme = isTheme(chosen) ? chosen : device.matches ? 'dark' : 'light';
    root.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0f0926' : '#f4f0fc');
    for (const control of document.querySelectorAll('[data-theme-switch]')) {
      control.setAttribute('aria-checked', String(theme === 'dark'));
    }
    document.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
  }

  /** The new theme opens like a lamp, from the switch that was pressed. */
  function showFrom(control) {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || still) return show();
    const { left, top, width, height } = control.getBoundingClientRect();
    root.style.setProperty('--lamp-x', `${left + width / 2}px`);
    root.style.setProperty('--lamp-y', `${top + height / 2}px`);
    document.startViewTransition(show);
  }

  document.addEventListener('click', ({ target }) => {
    const control = target instanceof Element && target.closest('[data-theme-switch]');
    if (!control) return;
    chosen = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('theme', chosen);
    } catch {
      // It still changes, until the page is closed.
    }
    showFrom(control);
  });
  device.addEventListener('change', show);
  // The same choice in the other tabs.
  window.addEventListener('storage', ({ key }) => {
    if (key !== 'theme') return;
    chosen = read();
    show();
  });
  // The website around the chat changed its own theme.
  window.addEventListener('message', ({ source, data }) => {
    if (source !== window.parent || data?.type !== 'ai-support-agent:theme') return;
    chosen = isTheme(data.theme) ? data.theme : null;
    show();
  });

  show();
  // Switches that are written in the page itself exist only now.
  document.addEventListener('DOMContentLoaded', show);
})();
