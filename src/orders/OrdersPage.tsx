import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { errorMessage, type OrderInfo } from '../api/client';
import { useMay } from '../auth/rights';
import { callAwake } from '../auth/session';
import { useGuard } from '../auth/useGuard';
import { useLoad } from '../auth/useLoad';
import { formatTime } from '../conversations/labels';
import { CsvBox } from '../csv/CsvBox';
import { Field } from '../ui/Field';
import { LoadState } from '../ui/LoadState';
import { usePolling } from '../ui/usePolling';
import '../shop-settings/products.css';

type Status = OrderInfo['status'];
type Change = { status?: Status; expectedOn?: string | null };

const STATUS_LABELS = {
  new: 'New',
  processing: 'Being prepared',
  shipped: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
} as const satisfies Record<Status, string>;

/** What the owner usually does next. */
const NEXT: Partial<Record<Status, { status: Status; label: string }>> = {
  new: { status: 'processing', label: 'Confirm' },
  processing: { status: 'shipped', label: 'Send it out' },
  shipped: { status: 'delivered', label: 'Mark as delivered' },
};

const day = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

export function OrdersPage() {
  const guard = useGuard();
  const may = useMay();
  const [search, setSearch] = useState('');
  const query = search ? `?${new URLSearchParams({ search })}` : '';
  const list = useLoad<{ orders: OrderInfo[] }>(`/orders${query}`);
  const { data, problem, loading, reload, refresh } = list;
  usePolling(refresh, 30_000, data);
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
        Orders from the chat arrive here. Customers can also ask where an order is, after they enter
        its number together with their phone number or email.
      </p>
      {may('manager') && (
        <CsvBox
          path="/orders"
          what="orders"
          hint="A new order needs Order number, Customer, Phone, Items and Total. Address, Status and Expected on are optional. For a known order, the file changes only the columns it has. In Excel, save it as CSV UTF-8."
          onDone={reload}
        />
      )}
      <SearchField onSearch={setSearch} />
      <LoadState loading={loading} problem={problem} onRetry={reload} />
      {orders?.length === 0 && search && <p>No order matches “{search}”.</p>}
      {orders?.length === 0 && !search && !may('manager') && <p>No orders yet.</p>}
      {orders?.length === 0 && !search && may('manager') && (
        <section className="panel">
          <h2>No orders yet</h2>
          <p>
            Add your <Link to="/dashboard/products">products</Link>, and customers can order in the
            chat. Or add a few invented orders to try the order check.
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
            <Order
              key={order.id}
              order={order}
              onChange={async (body) => {
                await guard(callAwake(`/orders/${order.id}`, { method: 'PATCH', body }));
                await reload();
              }}
            />
          ))}
        </ul>
      )}
    </>
  );
}

/** Asks the server only once the owner stops typing. */
function SearchField({ onSearch }: { onSearch: (search: string) => void }) {
  const [typed, setTyped] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => onSearch(typed.trim()), 350);
    return () => clearTimeout(timer);
  }, [typed, onSearch]);
  return (
    <div className="order-search">
      <Field
        label="Find an order"
        type="search"
        placeholder="Number, name or phone"
        maxLength={60}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
      />
    </div>
  );
}

type OrderProps = { order: OrderInfo; onChange: (change: Change) => Promise<void> };

function Order({ order, onChange }: OrderProps) {
  const { number, status, items, totalTaka, deliveryTaka, expectedOn } = order;
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const next = NEXT[status];

  function run(change: Change) {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    onChange(change)
      .catch((error: unknown) => setProblem(errorMessage(error)))
      .finally(() => setBusy(false));
  }

  return (
    <li className="stub">
      <div className="stub-side">
        <strong>{number}</strong>
        <span className="state" data-status={status}>
          {STATUS_LABELS[status]}
        </span>
        <time dateTime={order.createdAt}>{formatTime(order.createdAt)}</time>
      </div>
      <div className="stub-body">
        <p>
          {items}, {totalTaka} taka
          {deliveryTaka !== null && ` (delivery ${deliveryTaka})`}
        </p>
        <p className="hint">
          {[order.customerName, order.email].filter(Boolean).join(', ')},{' '}
          <a href={`tel:${order.phone}`}>{order.phone}</a>
        </p>
        {order.address && <p className="hint">{order.address}</p>}
        {expectedOn && <p className="hint">Expected {day.format(new Date(expectedOn))}</p>}
        {next && (
          <p className="actions">
            <button
              type="button"
              className="primary"
              aria-disabled={busy}
              onClick={() => run({ status: next.status })}
            >
              {next.label}
            </button>
          </p>
        )}
        <details className="order-more">
          <summary>Change</summary>
          <div className="order-step">
            <div className="field">
              <label>
                State of {number}
                <select
                  value={status}
                  onChange={(event) => run({ status: event.target.value as Status })}
                >
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <Field
              label="Arrives on"
              type="date"
              defaultValue={expectedOn ?? ''}
              onChange={(event) => run({ expectedOn: event.target.value || null })}
            />
          </div>
        </details>
        {problem && (
          <p role="alert" className="problem">
            {problem}
          </p>
        )}
      </div>
    </li>
  );
}
