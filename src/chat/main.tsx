import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../fonts.css';
import '../base.css';
import { ChatWindow } from './ChatWindow';
import './frame.css';

const root = document.getElementById('root');
if (!root) throw new Error('The page has no #root element');

const key = new URLSearchParams(location.search).get('key') ?? '';
const inFrame = window.parent !== window;

/** `embed.js` on the website listens for this. It holds nothing private, so any website may read it. */
const close = () => window.parent.postMessage('ai-support-agent:close', '*');

createRoot(root).render(
  <StrictMode>
    <ChatWindow widgetKey={key} onClose={inFrame ? close : undefined} />
  </StrictMode>,
);
