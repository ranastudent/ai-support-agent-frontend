import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../fonts.css';
import '../base.css';
import { waitedEarlier } from '../api/wake';
import { ChatWindow } from './ChatWindow';
import './frame.css';

const root = document.getElementById('root');
if (!root) throw new Error('The page has no #root element');

const values = new URLSearchParams(location.search);
const key = values.get('key') ?? '';
waitedEarlier(Number(values.get('waking') ?? 0));
const inFrame = window.parent !== window;

/** `embed.js` on the website listens for this. It holds nothing private, so any website may read it. */
const close = () => window.parent.postMessage('ai-support-agent:close', '*');

createRoot(root).render(
  <StrictMode>
    <ChatWindow
      widgetKey={key}
      question={values.get('ask') ?? ''}
      onClose={inFrame ? close : undefined}
    />
  </StrictMode>,
);
