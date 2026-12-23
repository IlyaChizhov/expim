const moscowDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' });

/** Сегодня по Москве, YYYY-MM-DD. */
export const today = (): string => moscowDay.format(new Date());

export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // Date сдвигает 30 февраля на март, поэтому сверяем с исходной строкой.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** «06.12», а если год отличается от года второй даты, то «06.12.2025». */
export function formatDay(date: string, relativeTo = date): string {
  const [year, month, day] = date.split('-');
  return relativeTo.startsWith(year) ? `${day}.${month}` : `${day}.${month}.${year}`;
}
