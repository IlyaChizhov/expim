import type { ExpenseKind, Marketplace } from './api';

const NBSP = '\u00a0';
const MINUS = '\u2212';

export const MARKETPLACES: Record<Marketplace, string> = { ozon: 'Ozon', wb: 'Wildberries' };
export const EXPENSE_KINDS: Record<ExpenseKind, string> = {
  commission: 'Комиссия',
  logistics: 'Логистика',
  ads: 'Реклама',
};

export const integer = (value: number) =>
  (value < 0 ? MINUS : '') + String(Math.abs(value)).replace(/\B(?=(\d{3})+$)/g, NBSP);

export const hasKopecks = (values: number[]) => values.some((value) => value % 100 !== 0);

/** Копейки в рубли без знака валюты. Копейки пишутся, если они есть или если их просит колонка. */
export function amount(kopecks: number, withKopecks = hasKopecks([kopecks])): string {
  const abs = Math.abs(kopecks);
  const rubles = integer(Math.floor(abs / 100));
  const rest = withKopecks ? `,${String(abs % 100).padStart(2, '0')}` : '';
  return (kopecks < 0 ? MINUS : '') + rubles + rest;
}

export const money = (kopecks: number) => `${amount(kopecks)}${NBSP}₽`;
export const pieces = (qty: number) => `${integer(qty)}${NBSP}шт.`;
export const percent = (value: number | null) =>
  value === null ? '—' : `${value < 0 ? MINUS : ''}${Math.abs(value).toFixed(1).replace('.', ',').replace(/\B(?=(\d{3})+,)/g, NBSP)}${NBSP}%`;

/** Проценты с одним знаком, половина округляется от нуля. То же правило в server/src/common/money.ts. */
export function share(part: number, whole: number): number | null {
  if (whole === 0) return null;
  const rounded = Math.round(Math.abs(part * 1000) / whole) / 10;
  return part < 0 && rounded > 0 ? -rounded : rounded;
}

export function plural(count: number, one: string, few: string, many: string): string {
  const tens = count % 100;
  const units = count % 10;
  const word = tens > 10 && tens < 15 ? many : units === 1 ? one : units > 1 && units < 5 ? few : many;
  return `${integer(count)}${NBSP}${word}`;
}

/** «1 500», «1499,9» и «1499.90» в целые копейки; null, если это не сумма в рублях. */
export function parseRubles(text: string): number | null {
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(text.replace(/\s/g, ''));
  if (!match) return null;
  const kopecks = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(kopecks) ? kopecks : null;
}

export function parseQty(text: string): number | null {
  const value = text.replace(/\s/g, '');
  return /^\d+$/.test(value) && Number(value) > 0 && Number.isSafeInteger(Number(value)) ? Number(value) : null;
}

const moscowDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' });

/** Сегодня по Москве, как на сервере, YYYY-MM-DD. */
export const today = () => moscowDay.format(new Date());

export function fullDate(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day}.${month}.${year}`;
}

/** ДД.ММ, а для любого года, кроме текущего, ДД.ММ.ГГГГ. */
export const shortDate = (iso: string) =>
  iso.slice(0, 4) === today().slice(0, 4) ? fullDate(iso).slice(0, 5) : fullDate(iso);
