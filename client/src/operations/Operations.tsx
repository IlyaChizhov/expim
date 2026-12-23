import { useState } from 'react';
import { useQuery, withParams, type Operation } from '../api';
import type { Metric } from '../details/metric';
import { amount, hasKopecks, integer, MARKETPLACES, shortDate } from '../format';
import { periodLabel, type Range } from '../period/period';
import { Choice } from '../ui/Choice';
import { Figure } from '../ui/Figure';
import { LoadError } from '../ui/LoadError';
import { MarketplaceMark } from '../ui/MarketplaceMark';

type Sale = Extract<Operation, { type: 'sale' }>;
type Filter = 'all' | Operation['type'];

const FILTERS = [
  ['all', 'Все'],
  ['sale', 'Продажи'],
  ['purchase', 'Поступления'],
] as const satisfies readonly (readonly [Filter, string])[];

interface Props {
  /** null, пока период введён с ошибкой. */
  period: Range | null;
  version: number;
  onOpenSale: (sale: Sale, metric: Metric) => void;
}

export function Operations({ period, version, onOpenSale }: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  const { data, error, loading, retry } = useQuery<Operation[]>(
    period && withParams('/api/operations', { from: period.from, to: period.to }),
    version,
  );
  const shown = data?.filter((operation) => filter === 'all' || operation.type === filter) ?? [];
  const withKopecks = hasKopecks(shown.flatMap((o) => [o.unitPrice, o.total, o.type === 'sale' ? o.profit : 0]));

  return (
    <section aria-labelledby="operations-title" aria-busy={loading}>
      <div className="section-head">
        <h2 id="operations-title">Операции {period && periodLabel(period)}</h2>
        <Choice label="Вид операций" options={FILTERS} value={filter} onChange={setFilter} />
      </div>
      {error ? (
        <LoadError error={error} onRetry={retry} />
      ) : !data ? (
        <p className="soft">Загружаем операции…</p>
      ) : shown.length === 0 ? (
        <p>В этом периоде таких операций нет.</p>
      ) : (
        <table className="table operations" role="table" aria-labelledby="operations-title">
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">
                Операция
              </th>
              <th scope="col" role="columnheader">
                Товар
              </th>
              <th scope="col" role="columnheader">
                Штук
              </th>
              <th scope="col" role="columnheader">
                Цена, ₽
              </th>
              <th scope="col" role="columnheader">
                Сумма, ₽
              </th>
              <th scope="col" role="columnheader">
                Прибыль, ₽
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {shown.map((operation) => (
              <Row
                key={`${operation.type}-${operation.id}`}
                operation={operation}
                withKopecks={withKopecks}
                onOpenSale={onOpenSale}
              />
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

interface RowProps {
  operation: Operation;
  withKopecks: boolean;
  onOpenSale: Props['onOpenSale'];
}

function Row({ operation, withKopecks, onOpenSale }: RowProps) {
  const date = shortDate(operation.date);
  const money = (value: number) => amount(value, withKopecks);
  const sale = operation.type === 'sale' ? operation : null;
  return (
    <tr role="row">
      <th scope="row" role="rowheader">
        <span className="date">{date}</span>{' '}
        <MarketplaceMark id={sale ? sale.marketplace : 'purchase'} />
        {sale ? `Продажа, ${MARKETPLACES[sale.marketplace]}` : 'Поступление'}
      </th>
      <td role="cell" data-label="Товар" className="text">
        {operation.productName}
      </td>
      <td role="cell" data-label="Штук">
        {integer(operation.qty)}
      </td>
      <td role="cell" data-label="Цена, ₽">
        {money(operation.unitPrice)}
      </td>
      <td role="cell" data-label="Сумма, ₽">
        {sale ? (
          <Figure label={`Выручка, продажа ${date}`} onClick={() => onOpenSale(sale, 'revenue')}>
            {money(sale.total)}
          </Figure>
        ) : (
          money(operation.total)
        )}
      </td>
      <td role="cell" data-label="Прибыль, ₽" className={sale ? undefined : 'none'}>
        {sale && (
          <Figure label={`Прибыль, продажа ${date}`} loss={sale.profit < 0} onClick={() => onOpenSale(sale, 'profit')}>
            {money(sale.profit)}
          </Figure>
        )}
      </td>
    </tr>
  );
}
