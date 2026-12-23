import { useQuery, type Product } from '../api';
import { Field } from './Field';

export const NEW_PRODUCT = 'new';

interface Props {
  value: string;
  error?: string;
  /** Предложить завести новый товар. */
  allowNew?: boolean;
  onChange: (value: string) => void;
}

export function ProductField({ value, error, allowNew, onChange }: Props) {
  const { data: products, error: loadError, retry } = useQuery<Product[]>('/api/products');
  return (
    <Field label="Товар" error={error}>
      {(control) => (
        <>
          <select {...control} value={value} onChange={(event) => onChange(event.target.value)}>
            <option value="" disabled>
              {products || loadError ? 'Выберите товар' : 'Загружаем товары…'}
            </option>
            {products?.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
            {allowNew && <option value={NEW_PRODUCT}>Новый товар…</option>}
          </select>
          {loadError && (
            <p className="error">
              Список товаров не загрузился.{' '}
              <button type="button" className="quiet" onClick={retry}>
                Повторить
              </button>
            </p>
          )}
        </>
      )}
    </Field>
  );
}
