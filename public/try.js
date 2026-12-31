// Adds the script tag from the dashboard to this test page.
const values = new URLSearchParams(location.search);
const key = values.get('key');
if (key) {
  const script = document.createElement('script');
  script.src = '/embed.js';
  script.dataset.key = key;
  script.dataset.color = values.get('color') ?? '';
  script.dataset.theme = values.get('theme') ?? '';
  document.body.append(script);
} else {
  document.getElementById('help').textContent =
    'Open this page from "Chat widget" in the dashboard to see your chat here.';
}
