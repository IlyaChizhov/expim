import type { Report, ReportRow, Totals } from '../api';
import type { Metric, OpenDetails, Scope } from '../details/metric';
import { METRICS } from '../details/metric';
import { amount, hasKopecks, MARKETPLACES, money, percent, share } from '../format';
import { Figure } from '../ui/Figure';
import { MarketplaceMark } from '../ui/MarketplaceMark';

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

/** Доли себестоимости, расходов и прибыли в выручке строки. */
function Split({ totals }: { totals: Totals }) {
  const parts = [
    ['cogs', totals.cogs],
    ['expenses', totals.expenses],
    ['profit', Math.max(0, totals.profit)],
  ] as const;
  return (
    <span className="split-bar">
      {parts.map(([metric, value]) => value > 0 && <span key={metric} className={metric} style={{ flexGrow: value }} />)}
    </span>
  );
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
          {scope.marketplace && <MarketplaceMark id={scope.marketplace} />}
          {name}
        </th>
        {COLUMNS.map((metric) => cell(metric, amount(totals[metric], withKopecks)))}
        {cell('margin', percent(totals.margin))}
        <td className="split" aria-hidden="true">
          <Split totals={totals} />
        </td>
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
            : 'Ни один товар не принёс прибыли.'}{' '}
          Нажмите на цифру, чтобы увидеть расчёт.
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
            <th className="split" aria-hidden="true">
              На что ушла выручка
            </th>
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
      <p className="legend" aria-hidden="true">
        {(['cogs', 'expenses', 'profit'] as const).map((metric) => (
          <span key={metric} className={metric}>
            {METRICS[metric]}
          </span>
        ))}
      </p>
    </section>
  );
}
