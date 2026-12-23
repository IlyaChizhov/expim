import { useEffect, useRef, useState } from 'react';
import { post, RequestError, type OperationResult } from '../api';
import { parseQty, parseRubles } from '../format';

type Errors<F extends string> = Partial<Record<F | 'form', string>>;

export const RUBLES_ERROR = 'Введите сумму в рублях, например 1500 или 1499,90';
export const priceError = (kopecks: number | null) =>
  kopecks === null ? RUBLES_ERROR : kopecks === 0 ? 'Цена должна быть больше нуля' : undefined;
export const QTY_ERROR = 'Введите целое число от 1';

/** Значения полей, проверка и отправка, общие для поступления и продажи. */
export function useOperationForm<F extends string>(initial: Record<F, string>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors<F>>({});
  const [saving, setSaving] = useState(false);
  const [rejections, setRejections] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  // Фокус на первое неверное поле только после отказа, а не при каждом исправлении.
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus();
  }, [rejections]);

  function reject(found: Errors<F>) {
    setErrors(found);
    setRejections((n) => n + 1);
  }

  function set(field: F, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
    // Ошибка снимается, как только человек начал исправлять поле.
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  async function submit(url: string, body: unknown, found: Errors<F>): Promise<OperationResult | null> {
    if (Object.values(found).some(Boolean)) {
      reject(found);
      return null;
    }
    setSaving(true);
    try {
      return await post<OperationResult>(url, body);
    } catch (error) {
      reject(toErrors(error, initial));
      setSaving(false);
      return null;
    }
  }

  return {
    values,
    errors,
    saving,
    formRef,
    set,
    submit,
    rubles: (field: F) => parseRubles(values[field]),
    qty: (field: F) => parseQty(values[field]),
  };
}

function toErrors<F extends string>(error: unknown, fields: Record<F, string>): Errors<F> {
  if (!(error instanceof RequestError) || error.status === 0) {
    return {
      form: 'Сервер не ответил. Прежде чем сохранять ещё раз, проверьте, не появилась ли операция в списке.',
    } as Errors<F>;
  }
  const { field, available } = error.body;
  const place = field && field in fields ? field : available !== undefined ? 'qty' : 'form';
  return { [place]: error.message } as Errors<F>;
}
