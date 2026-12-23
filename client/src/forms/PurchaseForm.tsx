import type { FormEvent } from 'react';
import type { CreatePurchase, OperationResult } from '../api';
import { money, today } from '../format';
import { Dialog } from '../ui/Dialog';
import { Field } from './Field';
import { FormFooter } from './FormFooter';
import { NEW_PRODUCT, ProductField } from './ProductField';
import { priceError, QTY_ERROR, useOperationForm } from './useOperationForm';

interface Props {
  onSaved: (date: string, result: OperationResult) => void;
  onClose: () => void;
}

export function PurchaseForm({ onSaved, onClose }: Props) {
  const form = useOperationForm({ date: today(), productId: '', newProductName: '', qty: '', unitCost: '' });
  const { values, errors, set } = form;
  const isNew = values.productId === NEW_PRODUCT;
  const qty = form.qty('qty');
  const unitCost = form.rubles('unitCost');

  async function save(event: FormEvent) {
    event.preventDefault();
    const name = values.newProductName.trim();
    const body = {
      date: values.date,
      ...(isNew ? { newProductName: name } : { productId: Number(values.productId) }),
      qty,
      unitCost,
    } as CreatePurchase;
    const result = await form.submit('/api/purchases', body, {
      date: values.date ? undefined : 'Укажите дату',
      productId: values.productId ? undefined : 'Выберите товар',
      newProductName: isNew && !name ? 'Введите название товара' : undefined,
      qty: qty === null ? QTY_ERROR : undefined,
      unitCost: priceError(unitCost),
    });
    if (result) onSaved(values.date, result);
  }

  return (
    <Dialog variant="form" title="Поступление" onClose={onClose}>
      <form ref={form.formRef} noValidate onSubmit={save}>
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
        <ProductField allowNew value={values.productId} error={errors.productId} onChange={(v) => set('productId', v)} />
        {isNew && (
          <Field label="Название нового товара" error={errors.newProductName}>
            {(control) => (
              <input
                {...control}
                autoComplete="off"
                value={values.newProductName}
                onChange={(event) => set('newProductName', event.target.value)}
              />
            )}
          </Field>
        )}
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
          <Field label="Цена закупки за штуку, ₽" error={errors.unitCost}>
            {(control) => (
              <input
                {...control}
                inputMode="decimal"
                autoComplete="off"
                value={values.unitCost}
                onChange={(event) => set('unitCost', event.target.value)}
              />
            )}
          </Field>
        </div>
        <p className="soft">Сумма поступления: {qty !== null && unitCost !== null ? money(qty * unitCost) : '—'}</p>
        <FormFooter error={errors.form} saving={form.saving} label="Сохранить поступление" />
      </form>
    </Dialog>
  );
}
