import type { FormEvent } from 'react';
import type { CreateSale, ExpenseKind, Marketplace, OperationResult } from '../api';
import { EXPENSE_KINDS, MARKETPLACES, money, today } from '../format';
import { Dialog } from '../ui/Dialog';
import { Field } from './Field';
import { FormFooter } from './FormFooter';
import { ProductField } from './ProductField';
import { priceError, QTY_ERROR, RUBLES_ERROR, useOperationForm } from './useOperationForm';

const KINDS = Object.keys(EXPENSE_KINDS) as ExpenseKind[];

interface Props {
  onSaved: (date: string, result: OperationResult) => void;
  onClose: () => void;
}

export function SaleForm({ onSaved, onClose }: Props) {
  const form = useOperationForm({
    date: today(),
    marketplace: '',
    productId: '',
    qty: '',
    unitPrice: '',
    commission: '',
    logistics: '',
    ads: '',
  });
  const { values, errors, set } = form;
  const qty = form.qty('qty');
  const unitPrice = form.rubles('unitPrice');

  async function save(event: FormEvent) {
    event.preventDefault();
    const body = {
      date: values.date,
      productId: Number(values.productId),
      marketplace: values.marketplace as Marketplace,
      qty,
      unitPrice,
      commission: form.rubles('commission'),
      logistics: form.rubles('logistics'),
      ads: form.rubles('ads'),
    } as CreateSale;
    const expenseError = (kind: ExpenseKind) =>
      form.rubles(kind) !== null
        ? undefined
        : values[kind].trim()
          ? RUBLES_ERROR
          : 'Введите сумму. Если расхода не было, введите 0';
    const result = await form.submit('/api/sales', body, {
      date: values.date ? undefined : 'Укажите дату',
      marketplace: values.marketplace ? undefined : 'Выберите площадку',
      productId: values.productId ? undefined : 'Выберите товар',
      qty: qty === null ? QTY_ERROR : undefined,
      unitPrice: priceError(unitPrice),
      commission: expenseError('commission'),
      logistics: expenseError('logistics'),
      ads: expenseError('ads'),
    });
    if (result) onSaved(values.date, result);
  }

  return (
    <Dialog variant="form" title="Продажа" onClose={onClose}>
      <form ref={form.formRef} noValidate onSubmit={save}>
        <div className="pair">
          <Field label="Дата" error={errors.date}>
            {(control) => (
              <input
                {...control}
                type="date"
                data-autofocus
                value={values.date}
                onChange={(event) => set('date', event.target.value)}
              />
            )}
          </Field>
          <Field label="Площадка" error={errors.marketplace}>
            {(control) => (
              <select {...control} value={values.marketplace} onChange={(event) => set('marketplace', event.target.value)}>
                <option value="" disabled>
                  Выберите площадку
                </option>
                {Object.entries(MARKETPLACES).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
        <ProductField value={values.productId} error={errors.productId} onChange={(v) => set('productId', v)} />
        <div className="pair">
          <Field label="Количество, шт." error={errors.qty}>
            {(control) => (
              <input
                {...control}
                inputMode="numeric"
                autoComplete="off"
                value={values.qty}
                onChange={(event) => set('qty', event.target.value)}
              />
            )}
          </Field>
          <Field label="Цена продажи за штуку, ₽" error={errors.unitPrice}>
            {(control) => (
              <input
                {...control}
                inputMode="decimal"
                autoComplete="off"
                value={values.unitPrice}
                onChange={(event) => set('unitPrice', event.target.value)}
              />
            )}
          </Field>
        </div>
        <p className="soft">Выручка: {qty !== null && unitPrice !== null ? money(qty * unitPrice) : '—'}</p>
        <fieldset>
          <legend>Расходы на всю продажу, ₽</legend>
          <p className="soft">Общая сумма за все штуки. Если расхода не было, введите 0.</p>
          <div className="triple">
            {KINDS.map((kind) => (
              <Field key={kind} label={EXPENSE_KINDS[kind]} error={errors[kind]}>
                {(control) => (
                  <input
                    {...control}
                    inputMode="decimal"
                    autoComplete="off"
                    value={values[kind]}
                    onChange={(event) => set(kind, event.target.value)}
                  />
                )}
              </Field>
            ))}
          </div>
        </fieldset>
        <FormFooter error={errors.form} saving={form.saving} label="Сохранить продажу" />
      </form>
    </Dialog>
  );
}
