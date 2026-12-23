import { shortDate, today } from '../format';

export type Preset = 'all' | 'month' | 'week';

export interface Range {
  from: string | null;
  to: string | null;
}

export interface Period extends Range {
  preset: Preset | null;
}

export function presetPeriod(preset: Preset): Period {
  if (preset === 'all') return { preset, from: null, to: null };
  const to = today();
  if (preset === 'month') return { preset, from: `${to.slice(0, 8)}01`, to };
  const from = new Date(`${to}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - 6);
  return { preset, from: from.toISOString().slice(0, 10), to };
}

export const isReversed = ({ from, to }: Range) => from !== null && to !== null && from > to;

export const isInside = (date: string, { from, to }: Range) =>
  (from === null || date >= from) && (to === null || date <= to);

export function periodLabel({ from, to }: Range): string {
  if (from && to) return from === to ? `за ${shortDate(from)}` : `за ${shortDate(from)} – ${shortDate(to)}`;
  if (from) return `с ${shortDate(from)}`;
  if (to) return `по ${shortDate(to)}`;
  return 'за всё время';
}
