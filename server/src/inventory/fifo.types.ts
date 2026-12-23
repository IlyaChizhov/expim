/** Входные данные расчёта: история одного товара. */
export interface FifoPurchase {
  id: number;
  date: string;
  qty: number;
}

export interface FifoSale {
  id: number;
  date: string;
  qty: number;
}

export interface FifoAllocation {
  saleId: number;
  purchaseId: number;
  qty: number;
}
