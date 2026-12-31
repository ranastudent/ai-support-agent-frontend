/** `embed.js` listens for this. It opens the chat with the question in the text box. */
document.getElementById('questions')?.addEventListener('click', ({ target }) => {
  if (!(target instanceof HTMLButtonElement)) return;
  const detail = target.textContent;
  document.dispatchEvent(new CustomEvent('ai-support-agent:ask', { detail }));
});

/** The chat takes the theme of the page around it. */
const tellChat = () =>
  document.dispatchEvent(
    new CustomEvent('ai-support-agent:theme', { detail: document.documentElement.dataset.theme }),
  );
document.addEventListener('themechange', tellChat);
// `embed.js` may start before or after this script.
window.addEventListener('load', tellChat);
