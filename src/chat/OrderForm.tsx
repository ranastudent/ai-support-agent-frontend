import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, errorMessage, type FormInput, type Shop } from '../api/client';
import { Field } from '../ui/Field';
import './order-form.css';

type Purchase = Extract<FormInput, { type: 'purchase' }>;
type Quantities = Record<string, number>;

const MOST = 50;

const TEXTS = {
  en: {
    loading: 'Loading the products…',
    again: 'Try again',
    add: 'Add a product',
    choose: 'Choose…',
    fewer: (name: string) => `One less: ${name}`,
    more: (name: string) => `One more: ${name}`,
    where: 'Where do you live?',
    free: 'free',
    name: 'Your name',
    phone: 'Phone number',
    address: 'Full address',
    addressHint: 'House, road and area. Only the shop sees this. The AI does not.',
    delivery: 'Delivery',
    total: 'You pay in cash',
    send: 'Send the order',
    sending: 'Sending…',
    taka: (amount: number) => `${amount.toLocaleString('en-IN')} taka`,
    ordered: (items: string) => `I order ${items}.`,
  },
  bn: {
    loading: 'পণ্যগুলো আসছে…',
    again: 'আবার চেষ্টা করুন',
    add: 'পণ্য যোগ করুন',
    choose: 'বেছে নিন…',
    fewer: (name: string) => `একটা কমান: ${name}`,
    more: (name: string) => `একটা বাড়ান: ${name}`,
    where: 'আপনি কোথায় থাকেন?',
    free: 'ফ্রি',
    name: 'আপনার নাম',
    phone: 'ফোন নম্বর',
    address: 'পুরো ঠিকানা',
    addressHint: 'বাড়ি, রাস্তা ও এলাকা। শুধু দোকান এটা দেখে, AI দেখে না।',
    delivery: 'ডেলিভারি',
    total: 'নগদ দেবেন',
    send: 'অর্ডার পাঠান',
    sending: 'পাঠানো হচ্ছে…',
    taka: (amount: number) => `${amount.toLocaleString('bn-BD')} টাকা`,
    ordered: (items: string) => `আমি অর্ডার করছি: ${items}।`,
  },
};

type Props = {
  /** The products that the customer named, as the agent wrote them. */
  chosen: string | null;
  bengali: boolean;
  loadShop: () => Promise<Shop>;
  onSubmit: (input: Purchase) => Promise<void>;
};

/** Products, delivery and total. The API checks every price again before it saves the order. */
export function OrderForm({ chosen, bengali, loadShop, onSubmit }: Props) {
  const texts = TEXTS[bengali ? 'bn' : 'en'];
  const [shop, setShop] = useState<Shop | null>(null);
  const [quantities, setQuantities] = useState<Quantities>(() => readChosen(chosen));
  const [areaName, setAreaName] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<unknown>(null);
  const fields = problem instanceof ApiError ? problem.fields : {};

  const load = () => loadShop().then(setShop, setProblem);
  useEffect(() => {
    let left = false;
    loadShop().then(
      (loaded) => !left && setShop(loaded),
      (error: unknown) => !left && setProblem(error),
    );
    return () => {
      left = true;
    };
    // The products of one form are loaded once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!shop) {
    return problem === null ? (
      <p className="order-form" role="status">
        {texts.loading}
      </p>
    ) : (
      <div className="chat-form order-form">
        <p className="problem" role="alert">
          {errorMessage(problem)}
        </p>
        <button
          type="button"
          onClick={() => {
            setProblem(null);
            void load();
          }}
        >
          {texts.again}
        </button>
      </div>
    );
  }

  const lines = shop.products.flatMap((product) => {
    const quantity = quantities[product.id] ?? 0;
    return quantity > 0 ? [{ ...product, quantity }] : [];
  });
  const others = shop.products.filter(({ id }) => !quantities[id]);
  const area = shop.deliveryAreas.find(({ name }) => name === areaName) ?? shop.deliveryAreas[0];
  const goods = lines.reduce((sum, { priceTaka, quantity }) => sum + priceTaka * quantity, 0);
  const isFree = shop.freeDeliveryFrom !== null && goods >= shop.freeDeliveryFrom;
  const delivery = isFree ? 0 : (area?.priceTaka ?? 0);
  const total = goods + delivery;
  const change = (id: string, quantity: number) =>
    setQuantities((all) => ({ ...all, [id]: Math.min(MOST, Math.max(0, quantity)) }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !area || lines.length === 0) return;
    const data = new FormData(event.currentTarget);
    const read = (name: string) => (data.get(name) as string | null) ?? '';
    setBusy(true);
    setProblem(null);
    try {
      await onSubmit({
        type: 'purchase',
        text: texts.ordered(lines.map(({ name, quantity }) => `${quantity} x ${name}`).join(', ')),
        body: {
          items: lines.map(({ id, quantity }) => ({ productId: id, quantity })),
          area: area.name,
          name: read('name'),
          phone: read('phone'),
          address: read('address'),
          totalTaka: total,
        },
      });
    } catch (error) {
      setProblem(error);
      // The customer must see the new price before they send the order again.
      if (error instanceof ApiError && error.code === 'order_changed') void load();
    } finally {
      setBusy(false);
    }
  }

  const known = fields.name || fields.phone || fields.address;
  return (
    <form className="chat-form order-form" noValidate onSubmit={(event) => void submit(event)}>
      <ul className="order-lines">
        {lines.map(({ id, name, priceTaka, quantity }) => (
          <li key={id}>
            <span className="order-name">
              {name}
              <small>{texts.taka(priceTaka * quantity)}</small>
            </span>
            <span className="stepper">
              <button
                type="button"
                aria-label={texts.fewer(name)}
                onClick={() => change(id, quantity - 1)}
              >
                −
              </button>
              <output>{bengali ? quantity.toLocaleString('bn-BD') : quantity}</output>
              <button
                type="button"
                aria-label={texts.more(name)}
                onClick={() => change(id, quantity + 1)}
              >
                +
              </button>
            </span>
          </li>
        ))}
      </ul>
      {others.length > 0 && (
        <div className="field">
          <label>
            {texts.add}
            <select value="" onChange={(event) => change(event.target.value, 1)}>
              <option value="">{texts.choose}</option>
              {others.map(({ id, name, priceTaka }) => (
                <option key={id} value={id}>
                  {name}, {texts.taka(priceTaka)}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <fieldset className="areas">
        <legend>{texts.where}</legend>
        {shop.deliveryAreas.map(({ name, priceTaka }) => (
          <label key={name}>
            <input
              type="radio"
              name="area"
              checked={name === area?.name}
              onChange={() => setAreaName(name)}
            />
            {name}
            <small>{isFree ? texts.free : texts.taka(priceTaka)}</small>
          </label>
        ))}
      </fieldset>
      <Field
        label={texts.name}
        name="name"
        maxLength={100}
        autoComplete="name"
        error={fields.name}
      />
      <Field
        label={texts.phone}
        name="phone"
        type="tel"
        maxLength={30}
        autoComplete="tel"
        error={fields.phone}
      />
      <Field
        multiline
        label={texts.address}
        name="address"
        maxLength={300}
        rows={2}
        autoComplete="street-address"
        hint={texts.addressHint}
        error={fields.address}
      />
      <dl className="order-total">
        <div>
          <dt>{texts.delivery}</dt>
          <dd>{delivery === 0 ? texts.free : texts.taka(delivery)}</dd>
        </div>
        <div>
          <dt>{texts.total}</dt>
          {/* The key starts the animation again when the total changes. */}
          <dd key={total}>{texts.taka(total)}</dd>
        </div>
      </dl>
      {problem !== null && !known && (
        <p className="problem" role="alert">
          {errorMessage(problem)}
        </p>
      )}
      <button type="submit" className="send-order" aria-disabled={busy || lines.length === 0}>
        {busy ? texts.sending : texts.send}
      </button>
    </form>
  );
}

function readChosen(value: string | null): Quantities {
  try {
    const items = JSON.parse(value ?? '[]') as { productId: string; quantity: number }[];
    return Object.fromEntries(items.map(({ productId, quantity }) => [productId, quantity]));
  } catch {
    return {};
  }
}
