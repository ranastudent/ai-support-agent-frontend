import { useState } from 'react';
import { ApiError, errorMessage, type Shop, type ShopSettings } from '../api/client';
import { Field } from '../ui/Field';

type Area = { id: string; name: string; price: string };
type Props = { shop: Shop; onSave: (settings: ShopSettings) => Promise<void> };

const MOST_AREAS = 5;
const newArea = (name = '', price = ''): Area => ({ id: crypto.randomUUID(), name, price });
/** An empty field must not become the amount 0. */
const toTaka = (text: string) => (text.trim() === '' ? Number.NaN : Number(text));

export function DeliveryForm({ shop, onSave }: Props) {
  const [takesOrders, setTakesOrders] = useState(shop.takesOrders);
  const [areas, setAreas] = useState<Area[]>(() =>
    shop.deliveryAreas.length > 0
      ? shop.deliveryAreas.map(({ name, priceTaka }) => newArea(name, String(priceTaka)))
      : [newArea()],
  );
  const [freeFrom, setFreeFrom] = useState(shop.freeDeliveryFrom?.toString() ?? '');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState<unknown>(null);
  const fields = problem instanceof ApiError ? problem.fields : {};
  const areaProblem = Object.keys(fields).some((name) => name.startsWith('deliveryAreas.'));

  const edit = (id: string, change: Partial<Area>) => {
    setSaved(false);
    setAreas((all) => all.map((area) => (area.id === id ? { ...area, ...change } : area)));
  };

  async function save() {
    if (busy) return;
    setBusy(true);
    setSaved(false);
    setProblem(null);
    // A line that was left empty is no area.
    const filled = areas.filter(({ name, price }) => name.trim() !== '' || price.trim() !== '');
    setAreas(filled.length > 0 ? filled : [newArea()]);
    try {
      await onSave({
        takesOrders,
        deliveryAreas: filled.map(({ name, price }) => ({ name, priceTaka: toTaka(price) })),
        freeDeliveryFrom: freeFrom.trim() === '' ? null : Number(freeFrom),
      });
      setSaved(true);
    } catch (error) {
      setProblem(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="panel delivery"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <h2>Orders and delivery</h2>
      <label className="switch">
        <input
          type="checkbox"
          checked={takesOrders}
          onChange={(event) => {
            setSaved(false);
            setTakesOrders(event.target.checked);
          }}
        />
        Customers can order in the chat
      </label>
      <fieldset>
        <legend>Where you deliver</legend>
        {areas.map(({ id, name, price }, index) => (
          <div className="area" key={id}>
            <Field
              label={`Area ${index + 1}`}
              value={name}
              maxLength={60}
              placeholder="Inside Dhaka"
              error={fields[`deliveryAreas.${index}.name`]}
              onChange={(event) => edit(id, { name: event.target.value })}
            />
            <Field
              label="Delivery in taka"
              type="number"
              inputMode="numeric"
              min={0}
              value={price}
              error={fields[`deliveryAreas.${index}.priceTaka`]}
              onChange={(event) => edit(id, { price: event.target.value })}
            />
            <button
              type="button"
              aria-label={`Remove area ${index + 1}`}
              onClick={() => {
                setSaved(false);
                setAreas((all) => all.filter((area) => area.id !== id));
              }}
            >
              ×
            </button>
          </div>
        ))}
        {areas.length < MOST_AREAS && (
          <button type="button" onClick={() => setAreas((all) => [...all, newArea()])}>
            Add an area
          </button>
        )}
      </fieldset>
      <Field
        label="Free delivery from, in taka"
        type="number"
        inputMode="numeric"
        min={0}
        value={freeFrom}
        hint="Leave it empty when delivery is never free."
        error={fields.freeDeliveryFrom}
        onChange={(event) => {
          setSaved(false);
          setFreeFrom(event.target.value);
        }}
      />
      {problem !== null && !areaProblem && !fields.freeDeliveryFrom && (
        <p role="alert" className="problem">
          {fields.deliveryAreas ?? errorMessage(problem)}
        </p>
      )}
      <p className="actions">
        <button type="submit" className="primary" aria-disabled={busy}>
          Save
        </button>
        {saved && (
          <span role="status" className="saved">
            Saved
          </span>
        )}
      </p>
    </form>
  );
}
