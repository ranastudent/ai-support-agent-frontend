import { useEffect, useState } from 'react';
import {
  ApiError,
  callApi,
  errorMessage,
  type Chat,
  type SentMessage,
  type Shop,
} from '../api/client';
import { wakeServer } from '../api/wake';
import { OrderForm } from '../chat/OrderForm';
import { useIsSlow } from '../ui/useIsSlow';
import { Waking } from '../ui/Waking';

type State =
  | { phase: 'opening' }
  | { phase: 'failed'; error: unknown }
  | { phase: 'open'; chosen: string | null; bengali: boolean }
  | { phase: 'sent'; reply: string };

/** Telegram and Messenger cannot show a form, so their customers fill it in here. */
export function OrderPage({ token }: { token: string }) {
  const [state, setState] = useState<State>({ phase: 'opening' });

  const isSlow = useIsSlow(state.phase === 'opening');

  useEffect(() => {
    let left = false;
    readOrder(token).then(
      (found) => !left && setState({ phase: 'open', ...found }),
      (error: unknown) => !left && setState({ phase: 'failed', error }),
    );
    return () => {
      left = true;
    };
  }, [token]);

  const isOver =
    state.phase === 'failed' && state.error instanceof ApiError && state.error.status === 401;
  return (
    <main className="order-page">
      <div className="order-slip chat">
        <h1>
          Your order <span lang="bn">আপনার অর্ডার</span>
        </h1>
        {state.phase === 'opening' && isSlow && <Waking />}
        {state.phase === 'failed' && (
          <p className="problem" role="alert">
            {isOver
              ? 'This link is too old. Ask the shop again in the chat, and you get a new one. এই লিংকের সময় শেষ। চ্যাটে আবার লিখুন, নতুন লিংক পাবেন।'
              : errorMessage(state.error)}
          </p>
        )}
        {state.phase === 'open' && (
          <OrderForm
            chosen={state.chosen}
            bengali={state.bengali}
            loadShop={() => callApi<Shop>('/chat/shop', { accessToken: token })}
            onSubmit={async ({ body }) => {
              const { message } = await callApi<SentMessage>('/chat/purchase', {
                method: 'POST',
                body,
                accessToken: token,
              });
              setState({ phase: 'sent', reply: message?.text ?? '' });
            }}
          />
        )}
        {state.phase === 'sent' && (
          <div role="status" className="order-sent">
            <p>{state.reply}</p>
            <p>You can close this page. এই পাতাটা বন্ধ করতে পারেন।</p>
          </div>
        )}
      </div>
    </main>
  );
}

/** The products are in the last form of the chat, not in the link. */
async function readOrder(token: string) {
  await wakeServer();
  const { messages } = await callApi<Chat>('/chat/messages', { accessToken: token });
  const last = messages.findLast(({ form }) => form?.type === 'purchase');
  return {
    chosen: last?.form?.value ?? null,
    bengali: /\p{Script=Bengali}/u.test(last?.text ?? ''),
  };
}
