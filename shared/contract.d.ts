// Контракт между сервером и интерфейсом.
// Деньги везде в целых копейках, даты в формате YYYY-MM-DD, границы периода включительные.

export type Marketplace = 'ozon' | 'wb';
export type ExpenseKind = 'commission' | 'logistics' | 'ads';

export interface Totals {
  revenue: number;
  cogs: number;
  expenses: number;
  profit: number;
  /** Проценты с одним знаком после запятой; null, если выручки нет. */
  margin: number | null;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
}

export interface ReportRow extends Totals {
  productId: number;
  productName: string;
  marketplace: Marketplace;
  qty: number;
}

export interface StockItem {
  productId: number;
  productName: string;
  qty: number;
  value: number;
}

export interface Stock {
  /** Дата, на конец которой посчитан остаток. */
  asOf: string;
  total: number;
  items: StockItem[];
}

/** GET /api/report?from&to (оба параметра необязательны) */
export interface Report {
  period: { from: string | null; to: string | null };
  totals: Totals;
  expensesByKind: Record<ExpenseKind, number>;
  /** Товар и площадка, по убыванию прибыли. */
  rows: ReportRow[];
  byMarketplace: (Totals & { marketplace: Marketplace })[];
  stock: Stock;
}

export interface Allocation {
  purchaseId: number;
  purchaseDate: string;
  qty: number;
  unitCost: number;
  cost: number;
}

export interface SaleDetails extends Totals {
  id: number;
  date: string;
  productId: number;
  productName: string;
  marketplace: Marketplace;
  qty: number;
  unitPrice: number;
  expensesByKind: Record<ExpenseKind, number>;
  allocations: Allocation[];
}

/** GET /api/report/details?from&to&productId&marketplace */
export interface ReportDetails {
  totals: Totals;
  /** По возрастанию даты. */
  sales: SaleDetails[];
}

/** GET /api/stock/lots?asOf&productId */
export interface StockLot {
  purchaseId: number;
  productId: number;
  productName: string;
  date: string;
  received: number;
  consumed: number;
  left: number;
  unitCost: number;
  value: number;
}

/** GET /api/operations?from&to&type=purchase|sale, новые сверху */
export type Operation =
  | { type: 'purchase'; id: number; date: string; productId: number; productName: string; qty: number; unitPrice: number; total: number }
  | { type: 'sale'; id: number; date: string; productId: number; productName: string; marketplace: Marketplace; qty: number; unitPrice: number; total: number; profit: number };

/** POST /api/purchases. Ровно одно из полей productId и newProductName. */
export interface CreatePurchase {
  date: string;
  productId?: number;
  newProductName?: string;
  qty: number;
  unitCost: number;
}

/** POST /api/sales. Расходы указаны суммой на всю продажу. */
export interface CreateSale {
  date: string;
  productId: number;
  marketplace: Marketplace;
  qty: number;
  unitPrice: number;
  commission: number;
  logistics: number;
  ads: number;
}

export interface Snapshot extends Totals {
  stockValue: number;
}

/** Ответ на создание операции: итоги за всё время до и после. */
export interface OperationResult {
  id: number;
  before: Snapshot;
  after: Snapshot;
  /** Уже существовавшие продажи, у которых изменилась себестоимость. */
  recalculatedSales: { id: number; date: string; productName: string; marketplace: Marketplace }[];
}

/** Тело ответов 400 и 422. */
export interface ApiError {
  message: string;
  field?: string;
  /** Для нехватки товара: сколько штук доступно на дату продажи. */
  available?: number;
}

// Также: GET /api/products -> Product[]; POST /api/reset -> 204, возвращает данные задания; GET /api/health -> { status: 'ok' }.
