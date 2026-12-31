/*
 * Puts the chat on a website:
 * <script async src="https://.../embed.js" data-key="w_..." data-color="#c2136b"></script>
 *
 * The chat itself runs in a frame, so it cannot read or change the website, and the styles of
 * the website cannot break it. The frame is loaded when a visitor opens the chat.
 *
 * The website can open the chat with a question in the text box. The visitor still sends it:
 * document.dispatchEvent(new CustomEvent('ai-support-agent:ask', { detail: 'Do you deliver?' }))
 *
 * data-theme="light" or data-theme="dark" fixes the theme. A website with its own switch says so:
 * document.dispatchEvent(new CustomEvent('ai-support-agent:theme', { detail: 'dark' }))
 */
(() => {
  const script = document.currentScript;
  const key = script?.dataset.key;
  if (!key || document.getElementById('ai-support-agent')) return;

  const color = /^#[0-9a-f]{6}$/i.test(script.dataset.color ?? '')
    ? script.dataset.color
    : '#c2136b';
  const address = new URL('/widget.html', script.src);
  address.searchParams.set('key', key);
  // Without data-theme="light" or "dark", the chat follows the device of the visitor.
  const isTheme = (theme) => theme === 'light' || theme === 'dark';
  if (isTheme(script.dataset.theme)) address.searchParams.set('theme', script.dataset.theme);

  const channels = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  const isLight = channels[0] * 0.299 + channels[1] * 0.587 + channels[2] * 0.114 > 160;

  const host = document.createElement('div');
  host.id = 'ai-support-agent';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      :host { all: initial; }
      button {
        position: fixed; right: 20px; bottom: 20px; z-index: 2147483000;
        width: 60px; height: 60px; padding: 0; border: 0; cursor: pointer;
        border-radius: 22px 22px 6px 22px; background: ${color};
        color: ${isLight ? '#000' : '#fff'};
        box-shadow: 0 6px 20px rgb(34 16 71 / 0.3); transition: transform 0.2s;
      }
      button:hover { transform: translateY(-3px) rotate(-3deg); }
      button:focus-visible { outline: 3px solid ${color}; outline-offset: 3px; }
      svg { display: block; margin: auto; }
      iframe {
        position: fixed; right: 20px; bottom: 92px; z-index: 2147483000;
        width: 380px; height: min(620px, calc(100dvh - 112px));
        border: 0; border-radius: 20px; box-shadow: 0 12px 48px rgb(34 16 71 / 0.35);
        transform-origin: bottom right; animation: open 0.25s ease-out;
      }
      [hidden] { display: none; }
      @keyframes open { from { opacity: 0; transform: translateY(16px) scale(0.96); } }
      @media (max-width: 480px) {
        iframe { inset: 0; width: 100%; height: 100dvh; border-radius: 0; }
      }
      @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
    </style>
    <button type="button" aria-label="Chat with us" aria-expanded="false">
      <svg width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor"
        stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M6 5h20a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H16l-7 5v-5H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z"/>
        <path d="M9 11h14M9 16h8"/>
      </svg>
    </button>`;
  // The free server sleeps. Asking it now means that it is often awake when the chat is opened.
  const askedAt = Date.now();
  fetch(new URL('/api/v1/wake', script.src), { mode: 'no-cors', cache: 'no-store' }).catch(
    () => undefined,
  );

  const button = root.querySelector('button');
  let frame = null;

  function setOpen(open, question) {
    if (question && frame) {
      frame.contentWindow.postMessage({ type: 'ai-support-agent:ask', question }, address.origin);
    }
    if (open && !frame) {
      if (question) address.searchParams.set('ask', question);
      // The count of the seconds in the chat goes on from here. A sleeping server first answers with
      // an error that this website cannot see, so the chat finds out itself if it has to wait.
      address.searchParams.set('waking', String(Date.now() - askedAt));
      frame = document.createElement('iframe');
      frame.title = 'Chat';
      // The chat needs the address of this website to check that it may be shown here.
      frame.referrerPolicy = 'origin';
      // For voice messages. The browser still asks the visitor first.
      frame.allow = 'microphone';
      frame.src = address.href;
      root.append(frame);
    }
    if (frame) frame.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (!open) {
      // The chat turns the microphone off.
      frame?.contentWindow.postMessage({ type: 'ai-support-agent:hidden' }, address.origin);
      button.focus();
    }
  }

  button.addEventListener('click', () => setOpen(!frame || frame.hidden));
  window.addEventListener('message', (event) => {
    const ours = frame && event.source === frame.contentWindow && event.origin === address.origin;
    if (ours && event.data === 'ai-support-agent:close') setOpen(false);
  });

  document.addEventListener('ai-support-agent:ask', ({ detail }) => {
    if (typeof detail === 'string') setOpen(true, detail);
  });

  document.addEventListener('ai-support-agent:theme', ({ detail: theme }) => {
    if (!isTheme(theme)) return;
    address.searchParams.set('theme', theme);
    frame?.contentWindow.postMessage({ type: 'ai-support-agent:theme', theme }, address.origin);
  });

  const show = () => document.body.append(host);
  if (document.body) show();
  else document.addEventListener('DOMContentLoaded', show);
})();
