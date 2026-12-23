import type { Totals } from '../../../shared/contract';

export type Sums = Pick<Totals, 'revenue' | 'cogs' | 'expenses'>;

/** Проценты с одним знаком, половина округляется от нуля. То же правило в client/src/format.ts. */
function percentOf(part: number, whole: number): number {
  const rounded = Math.round(Math.abs(part * 1000) / whole) / 10;
  return part < 0 && rounded > 0 ? -rounded : rounded;
}

/** Прибыль и маржа всегда считаются от сумм: усреднять готовую маржу нельзя. */
export function toTotals({ revenue, cogs, expenses }: Sums): Totals {
  const profit = revenue - cogs - expenses;
  const margin = revenue === 0 ? null : percentOf(profit, revenue);
  return { revenue, cogs, expenses, profit, margin };
}

export function sumTotals(rows: readonly Sums[]): Totals {
  const sum = (key: keyof Sums) => rows.reduce((total, row) => total + row[key], 0);
  return toTotals({ revenue: sum('revenue'), cogs: sum('cogs'), expenses: sum('expenses') });
}
