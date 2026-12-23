import type { FifoAllocation, FifoPurchase, FifoSale } from './fifo.types';

export class StockShortageError extends Error {
  constructor(
    readonly saleId: number,
    readonly date: string,
    readonly available: number,
    readonly requested: number,
  ) {
    super(`Не хватает товара на ${date}: доступно ${available}, нужно ${requested}`);
    this.name = 'StockShortageError';
  }
}

export function allocateFifo(purchases: FifoPurchase[], sales: FifoSale[]): FifoAllocation[] {
  // Порядок: дата, затем id; поступления дня доступны продажам того же дня.
  const lots = [...purchases].sort(byDateThenId).map((p) => ({ ...p, left: p.qty }));
  const allocations: FifoAllocation[] = [];

  for (const sale of [...sales].sort(byDateThenId)) {
    const inStock = lots.filter((lot) => lot.date <= sale.date && lot.left > 0);
    const available = inStock.reduce((sum, lot) => sum + lot.left, 0);
    if (available < sale.qty) {
      throw new StockShortageError(sale.id, sale.date, available, sale.qty);
    }

    let needed = sale.qty;
    for (const lot of inStock) {
      if (needed === 0) break;
      const qty = Math.min(lot.left, needed);
      lot.left -= qty;
      needed -= qty;
      allocations.push({ saleId: sale.id, purchaseId: lot.id, qty });
    }
  }

  return allocations;
}

function byDateThenId(a: { id: number; date: string }, b: { id: number; date: string }): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  return a.id - b.id;
}
