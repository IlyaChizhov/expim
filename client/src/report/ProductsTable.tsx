import type { Report, ReportRow, Totals } from '../api';
import type { Metric, OpenDetails, Scope } from '../details/metric';
import { METRICS } from '../details/metric';
import { amount, hasKopecks, MARKETPLACES, money, percent, share } from '../format';
import { Figure } from '../ui/Figure';

const COLUMNS = ['revenue', 'cogs', 'expenses', 'profit'] as const;

interface ProductGroup extends Totals {
  id: number;
  name: string;
  rows: ReportRow[];
}

/** Строки «товар и площадка» собираются по товару, самые прибыльные сверху. */
function groupByProduct(rows: ReportRow[]): ProductGroup[] {
  const groups = new Map<number, ProductGroup>();
  for (const row of rows) {
    const group = groups.get(row.productId) ?? {
      id: row.productId,
      name: row.productName,
      rows: [],
      revenue: 0,
      cogs: 0,
      expenses: 0,
      profit: 0,
      margin: null,
    };
    for (const column of COLUMNS) group[column] += row[column];
    group.margin = share(group.profit, group.revenue);
    group.rows.push(row);
    groups.set(row.productId, group);
  }
  return [...groups.values()].sort((a, b) => b.profit - a.profit);
}

export function ProductsTable({ report, onOpen }: { report: Report; onOpen: OpenDetails }) {
  const products = groupByProduct(report.rows);
  const best = products[0];
  const withKopecks = hasKopecks([report.totals, ...report.rows].flatMap((row) => COLUMNS.map((c) => row[c])));

  const line = (name: string, totals: Totals, scope: Scope, className: string) => {
    const key = `${scope.productId ?? 'all'}-${scope.marketplace ?? 'all'}`;
    const place = scope.marketplace && MARKETPLACES[scope.marketplace];
    const label = [scope.productName, place].filter(Boolean).join(', ') || 'Итого';
    const cell = (metric: Metric, text: string) => (
      <td key={metric} role="cell" data-label={METRICS[metric]}>
        <Figure
          label={`${METRICS[metric]}, ${label}`}
          loss={(metric === 'profit' || metric === 'margin') && totals.profit < 0}
          onClick={() => onOpen(metric, scope)}
        >
          {text}
        </Figure>
      </td>
    );
    return (
      <tr key={key} role="row" className={className}>
        <th scope="row" role="rowheader">
          {name}
        </th>
        {COLUMNS.map((metric) => cell(metric, amount(totals[metric], withKopecks)))}
        {cell('margin', percent(totals.margin))}
      </tr>
    );
  };

  return (
    <section aria-labelledby="products-title">
      <h2 id="products-title">Товары и площадки</h2>
      {best && (
        <p className="lead">
          {best.profit > 0
            ? `Больше всего прибыли принёс ${best.name}: ${money(best.profit)}.`
            : 'Ни один товар не принёс прибыли.'}
        </p>
      )}
      <table className="table products" role="table" aria-labelledby="products-title">
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col" role="columnheader">
              Товар, суммы в ₽
            </th>
            {[...COLUMNS, 'margin' as const].map((metric) => (
              <th key={metric} scope="col" role="columnheader">
                {METRICS[metric]}
              </th>
            ))}
          </tr>
        </thead>
        {products.map((product) => {
          const scope = { productId: product.id, productName: product.name };
          return (
            <tbody key={product.id} role="rowgroup">
              {line(product.name, product, scope, 'subtotal')}
              {product.rows.map((row) =>
                line(MARKETPLACES[row.marketplace], row, { ...scope, marketplace: row.marketplace }, 'nested'),
              )}
            </tbody>
          );
        })}
        <tfoot role="rowgroup">
          {report.byMarketplace.map((row) =>
            line(`Все товары, ${MARKETPLACES[row.marketplace]}`, row, { marketplace: row.marketplace }, ''),
          )}
          {line('Итого', report.totals, {}, 'total')}
        </tfoot>
      </table>
    </section>
  );
}
