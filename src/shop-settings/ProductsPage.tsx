import { useState, type FormEvent } from 'react';
import { ApiError, errorMessage, type ProductInfo, type Shop } from '../api/client';
import { callAwake } from '../auth/session';
import { useGuard } from '../auth/useGuard';
import { useLoad } from '../auth/useLoad';
import { CsvBox } from '../csv/CsvBox';
import { Field } from '../ui/Field';
import { LoadState } from '../ui/LoadState';
import { DeliveryForm } from './DeliveryForm';
import './products.css';

type ProductInput = Omit<ProductInfo, 'id'>;

/** What customers can order in the chat, and where it is delivered. */
export function ProductsPage() {
  const guard = useGuard();
  const { data, problem, loading, reload } = useLoad<Shop>('/shop');

  const change = async (method: 'POST' | 'PUT' | 'DELETE', path: string, body?: object) => {
    await guard(callAwake(`/shop${path}`, { method, body }));
    await reload();
  };

  return (
    <>
      <title>Products · AI Support Agent</title>
      <h1>Products</h1>
      <p className="lead">
        The agent knows these prices. When orders are on, customers can order in the chat and pay in
        cash on delivery.
      </p>
      <LoadState loading={loading} problem={problem} onRetry={reload} />
      {data && (
        <>
          <section className="panel" aria-labelledby="add-heading">
            <h2 id="add-heading">Add a product</h2>
            <ProductForm onSave={(product) => change('POST', '/products', product)} />
          </section>
          <CsvBox
            path="/shop/products"
            what="products"
            hint="A file needs the columns Name and Price, and can have In stock. A product with a known name gets the new price. In Excel, save the file as CSV UTF-8."
            onDone={reload}
          />
          {data.products.length === 0 && <p>No products yet.</p>}
          <ul className="products">
            {data.products.map((product) => (
              <Product
                key={product.id}
                product={product}
                onChange={(input) => change('PUT', `/products/${product.id}`, input)}
                onDelete={() => change('DELETE', `/products/${product.id}`)}
              />
            ))}
          </ul>
          <DeliveryForm shop={data} onSave={(settings) => change('PUT', '', settings)} />
        </>
      )}
    </>
  );
}

type FormProps = {
  start?: ProductInput;
  onSave: (product: ProductInput) => Promise<void>;
  onCancel?: () => void;
};

function ProductForm({ start, onSave, onCancel }: FormProps) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<unknown>(null);
  const fields = problem instanceof ApiError ? problem.fields : {};

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const price = data.get('price') as string;
    setBusy(true);
    setProblem(null);
    try {
      await onSave({
        name: data.get('name') as string,
        // An empty field must not become the price 0.
        priceTaka: price.trim() === '' ? Number.NaN : Number(price),
        inStock: start?.inStock ?? true,
      });
      form.reset();
    } catch (error) {
      setProblem(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="product-form" noValidate onSubmit={(event) => void save(event)}>
      <Field
        label="Name"
        name="name"
        defaultValue={start?.name}
        maxLength={100}
        autoComplete="off"
        error={fields.name}
      />
      <Field
        label="Price in taka"
        name="price"
        type="number"
        inputMode="numeric"
        min={0}
        defaultValue={start?.priceTaka}
        error={fields.priceTaka}
      />
      {problem !== null && !fields.name && !fields.priceTaka && (
        <p role="alert" className="problem">
          {errorMessage(problem)}
        </p>
      )}
      <p className="actions">
        <button type="submit" className="primary" aria-disabled={busy}>
          {start ? 'Save' : 'Add'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </p>
    </form>
  );
}

type ProductProps = {
  product: ProductInfo;
  onChange: (input: ProductInput) => Promise<void>;
  onDelete: () => Promise<void>;
};

function Product({ product, onChange, onDelete }: ProductProps) {
  const { name, priceTaka, inStock } = product;
  const [mode, setMode] = useState<'read' | 'edit' | 'delete'>('read');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  function run(work: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    work()
      .catch((error: unknown) => setProblem(errorMessage(error)))
      .finally(() => setBusy(false));
  }

  if (mode === 'edit') {
    return (
      <li>
        <ProductForm start={product} onSave={onChange} onCancel={() => setMode('read')} />
      </li>
    );
  }
  return (
    <li data-sold-out={!inStock}>
      <div className="product">
        <strong>{name}</strong>
        <span>{priceTaka.toLocaleString('en-IN')} taka</span>
      </div>
      {mode === 'delete' ? (
        <div className="actions">
          <button type="button" aria-disabled={busy} onClick={() => run(onDelete)}>
            Delete {name}
          </button>
          <button type="button" onClick={() => setMode('read')}>
            Keep it
          </button>
        </div>
      ) : (
        <div className="actions">
          <label className="switch">
            <input
              type="checkbox"
              checked={inStock}
              aria-label={`${name} is in stock`}
              onChange={() => run(() => onChange({ name, priceTaka, inStock: !inStock }))}
            />
            {inStock ? 'In stock' : 'Sold out'}
          </label>
          <button type="button" aria-label={`Edit ${name}`} onClick={() => setMode('edit')}>
            Edit
          </button>
          <button type="button" aria-label={`Delete ${name}`} onClick={() => setMode('delete')}>
            Delete
          </button>
        </div>
      )}
      {problem && (
        <p role="alert" className="problem">
          {problem}
        </p>
      )}
    </li>
  );
}
