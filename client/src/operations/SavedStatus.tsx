import type { OperationResult, Snapshot } from '../api';
import { fullDate, MARKETPLACES, money, plural, shortDate } from '../format';
import { isInside, periodLabel, type Range } from '../period/period';

export interface Saved {
  type: 'purchase' | 'sale';
  date: string;
  result: OperationResult;
}

const CHANGES = [
  ['cogs', 'Себестоимость'],
  ['profit', 'Прибыль'],
  ['stockValue', 'Остатки'],
] as const satisfies readonly (readonly [keyof Snapshot, string])[];

interface Props {
  saved: Saved;
  period: Range;
  onShowAll: () => void;
  onClose: () => void;
}

/** Что изменила сохранённая операция. Итоги сервер присылает за всё время. */
export function SavedStatus({ saved, period, onShowAll, onClose }: Props) {
  const { before, after, recalculatedSales } = saved.result;
  return (
    <div className="saved">
      <div>
        <p>
          <strong>
            {saved.type === 'sale' ? 'Продажа' : 'Поступление'} от {fullDate(saved.date)}: сохранено.
          </strong>{' '}
          Итоги за всё время:
        </p>
        <ul>
          {CHANGES.map(([field, name]) => (
            <li key={field}>
              {name}{' '}
              {before[field] === after[field]
                ? `${money(after[field])}, без изменений`
                : `${money(before[field])} → ${money(after[field])}`}
            </li>
          ))}
        </ul>
        {recalculatedSales.length > 0 && (
          <details>
            <summary>
              Пересчитана себестоимость: {plural(recalculatedSales.length, 'продажа', 'продажи', 'продаж')}
            </summary>
            <ul>
              {recalculatedSales.map((sale) => (
                <li key={sale.id}>
                  {shortDate(sale.date)}, {MARKETPLACES[sale.marketplace]}, {sale.productName}
                </li>
              ))}
            </ul>
          </details>
        )}
        {!isInside(saved.date, period) && (
          <p>
            Дата операции вне выбранного периода ({periodLabel(period)}), поэтому в списке операций её не видно.{' '}
            <button type="button" className="quiet" onClick={onShowAll}>
              Показать всё время
            </button>
          </p>
        )}
      </div>
      <button type="button" className="quiet" onClick={onClose}>
        Скрыть
      </button>
    </div>
  );
}
