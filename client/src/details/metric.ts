import type { ExpenseKind, Marketplace } from '../api';
import { EXPENSE_KINDS } from '../format';

export type Metric = 'revenue' | 'cogs' | 'expenses' | 'profit' | 'margin' | ExpenseKind;

export const METRICS: Record<Metric, string> = {
  revenue: 'Выручка',
  cogs: 'Себестоимость',
  expenses: 'Расходы',
  profit: 'Прибыль',
  margin: 'Маржа',
  ...EXPENSE_KINDS,
};

/** Продажи, из которых сложилась цифра. Без полей берутся все продажи периода. */
export interface Scope {
  productId?: number;
  productName?: string;
  marketplace?: Marketplace;
}

export type OpenDetails = (metric: Metric, scope?: Scope) => void;
