import { useState } from 'react';
import type { WidgetSettings } from '../api/client';

export function Snippet({ settings }: { settings: WidgetSettings }) {
  const { publicKey, color } = settings;
  const [news, setNews] = useState('');
  const code = `<script async src="${location.origin}/embed.js" data-key="${publicKey}" data-color="${color}"></script>`;
  const testPage = `/try.html?${new URLSearchParams({ key: publicKey, color })}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setNews('Copied.');
    } catch {
      setNews('Your browser did not allow copying. Select the code and copy it by hand.');
    }
  }

  return (
    <section className="panel" aria-labelledby="snippet-heading">
      <h2 id="snippet-heading">Put it on your website</h2>
      <p>Paste this line before the end of the page, just above &lt;/body&gt;.</p>
      <pre className="snippet">{code}</pre>
      <div className="actions">
        <button type="button" className="primary" onClick={() => void copy()}>
          Copy the code
        </button>
        <a className="button" href={testPage} target="_blank" rel="noreferrer">
          Try it on a test page
        </a>
      </div>
      <p role="status" className="hint">
        {news}
      </p>
    </section>
  );
}
