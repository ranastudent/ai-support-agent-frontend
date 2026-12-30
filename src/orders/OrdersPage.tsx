import { useState } from 'react';
import { errorMessage, type OrderInfo } from '../api/client';
import { callAwake } from '../auth/session';
import { useGuard } from '../auth/useGuard';
import { useLoad } from '../auth/useLoad';
import { LoadState } from '../ui/LoadState';

const STATUS_LABELS = {
  processing: 'Being prepared',
  shipped: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
} as const satisfies Record<OrderInfo['status'], string>;

const day = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

export function OrdersPage() {
  const guard = useGuard();
  const { data, problem, loading, reload } = useLoad<{ orders: OrderInfo[] }>('/orders');
  const [busy, setBusy] = useState(false);
  const [addProblem, setAddProblem] = useState<string | null>(null);

  async function addDemoOrders() {
    if (busy) return;
    setBusy(true);
    setAddProblem(null);
    try {
      await guard(callAwake('/orders/demo', { method: 'POST' }));
      await reload();
    } catch (error) {
      setAddProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const orders = data?.orders;
  return (
    <>
      <title>Orders · AI Support Agent</title>
      <h1>Orders</h1>
      <p className="lead">
        Customers ask about these in the chat. They see an order only after they enter its number
        together with its email or phone number.
      </p>
      <LoadState loading={loading} problem={problem} onRetry={reload} />
      {orders?.length === 0 && (
        <section className="panel">
          <h2>No orders yet</h2>
          <p>
            A real shop would connect its own system here. Add a few invented orders to try the
            order check.
          </p>
          <button
            type="button"
            className="primary"
            aria-disabled={busy}
            onClick={() => void addDemoOrders()}
          >
            Add demo orders
          </button>
          {addProblem && (
            <p role="alert" className="problem">
              {addProblem}
            </p>
          )}
        </section>
      )}
      {!!orders?.length && (
        <ul className="stubs">
          {orders.map((order) => (
            <li className="stub" key={order.id}>
              <div className="stub-side">
                <strong>{order.number}</strong>
                <span className="state" data-status={order.status}>
                  {STATUS_LABELS[order.status]}
                </span>
              </div>
              <div className="stub-body">
                <p>
                  {order.items}, {order.totalTaka} taka
                </p>
                <p className="hint">
                  {order.customerName}, {order.email}, {order.phone}
                </p>
                {order.expectedOn && (
                  <p className="hint">Expected {day.format(new Date(order.expectedOn))}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
