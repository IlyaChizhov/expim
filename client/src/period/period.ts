import { isoDate, shortDate, today } from '../format';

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
  const now = new Date();
  const from =
    preset === 'month'
      ? new Date(now.getFullYear(), now.getMonth(), 1)
      : new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
  return { preset, from: isoDate(from), to: today() };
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
