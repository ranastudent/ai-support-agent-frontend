import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../fonts.css';
import '../base.css';
import '../chat/chat.css';
import { OrderPage } from './OrderPage';
import './order.css';

const root = document.getElementById('root');
if (!root) throw new Error('The page has no #root element');

createRoot(root).render(
  <StrictMode>
    <OrderPage token={location.hash.slice(1)} />
  </StrictMode>,
);
