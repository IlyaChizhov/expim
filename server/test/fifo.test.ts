import { describe, expect, it } from 'vitest';
import { allocateFifo, StockShortageError } from '../src/inventory/fifo';
import type { FifoPurchase, FifoSale } from '../src/inventory/fifo.types';

// Товар А из задания.
const purchases = [
  { id: 1, date: '2026-12-01', qty: 1, unitCost: 800 },
  { id: 2, date: '2026-12-03', qty: 3, unitCost: 1000 },
];
const sales: FifoSale[] = [
  { id: 1, date: '2026-12-05', qty: 2 },
  { id: 2, date: '2026-12-06', qty: 1 },
];

function costOf(saleId: number, lots: typeof purchases, allSales: FifoSale[]): number {
  return allocateFifo(lots, allSales)
    .filter((a) => a.saleId === saleId)
    .reduce((sum, a) => sum + a.qty * lots.find((p) => p.id === a.purchaseId)!.unitCost, 0);
}

function shortageOf(lots: FifoPurchase[], allSales: FifoSale[]): StockShortageError {
  try {
    allocateFifo(lots, allSales);
  } catch (error) {
    expect(error).toBeInstanceOf(StockShortageError);
    return error as StockShortageError;
  }
  throw new Error('Ожидалась нехватка товара');
}

describe('allocateFifo', () => {
  it('списывает товар А из задания: себестоимость 1800 и 1000, остаток 1 шт', () => {
    const allocations = allocateFifo(purchases, sales);

    expect(allocations).toEqual([
      { saleId: 1, purchaseId: 1, qty: 1 },
      { saleId: 1, purchaseId: 2, qty: 1 },
      { saleId: 2, purchaseId: 2, qty: 1 },
    ]);
    expect(costOf(1, purchases, sales)).toBe(1800);
    expect(costOf(2, purchases, sales)).toBe(1000);
    const received = purchases.reduce((sum, p) => sum + p.qty, 0);
    const consumed = allocations.reduce((sum, a) => sum + a.qty, 0);
    expect(received - consumed).toBe(1);
  });

  it('поступление задним числом меняет себестоимость продажи 05.12 на 1700', () => {
    const lots = [...purchases, { id: 3, date: '2026-12-02', qty: 1, unitCost: 900 }];
    const before = structuredClone(lots);

    expect(costOf(1, lots, sales)).toBe(1700);
    expect(lots).toEqual(before); // входной массив не пересортирован
  });

  it('продажа 2 шт 08.12 не проходит: доступна 1 шт', () => {
    const error = shortageOf(purchases, [...sales, { id: 3, date: '2026-12-08', qty: 2 }]);

    expect(error).toMatchObject({ saleId: 3, date: '2026-12-08', available: 1, requested: 2 });
  });

  it('продажа 2 шт задним числом 04.12 не проходит: не хватает на продажу 06.12', () => {
    const error = shortageOf(purchases, [...sales, { id: 3, date: '2026-12-04', qty: 2 }]);

    expect(error).toMatchObject({ saleId: 2, date: '2026-12-06', available: 0, requested: 1 });
  });

  it('поступление в день продажи покрывает продажу', () => {
    expect(
      allocateFifo([{ id: 7, date: '2026-12-05', qty: 2 }], [{ id: 1, date: '2026-12-05', qty: 2 }]),
    ).toEqual([{ saleId: 1, purchaseId: 7, qty: 2 }]);
  });

  it('поступление после продажи её не покрывает', () => {
    const error = shortageOf(
      [{ id: 7, date: '2026-12-06', qty: 5 }],
      [{ id: 1, date: '2026-12-05', qty: 1 }],
    );

    expect(error).toMatchObject({ saleId: 1, available: 0, requested: 1 });
  });
});
