/** `embed.js` listens for this. It opens the chat with the question in the text box. */
document.getElementById('questions')?.addEventListener('click', ({ target }) => {
  if (!(target instanceof HTMLButtonElement)) return;
  const detail = target.textContent;
  document.dispatchEvent(new CustomEvent('ai-support-agent:ask', { detail }));
});
