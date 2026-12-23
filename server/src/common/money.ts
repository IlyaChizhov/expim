import type { Totals } from '../../../shared/contract';

export type Sums = Pick<Totals, 'revenue' | 'cogs' | 'expenses'>;

/** Прибыль и маржа всегда считаются от сумм: усреднять готовую маржу нельзя. */
export function toTotals({ revenue, cogs, expenses }: Sums): Totals {
  const profit = revenue - cogs - expenses;
  const margin = revenue === 0 ? null : Math.round((profit / revenue) * 1000) / 10;
  return { revenue, cogs, expenses, profit, margin };
}

export function sumTotals(rows: readonly Sums[]): Totals {
  const sum = (key: keyof Sums) => rows.reduce((total, row) => total + row[key], 0);
  return toTotals({ revenue: sum('revenue'), cogs: sum('cogs'), expenses: sum('expenses') });
}
