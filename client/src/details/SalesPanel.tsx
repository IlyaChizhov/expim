import { useQuery, withParams, type ExpenseKind, type ReportDetails, type SaleDetails } from '../api';
import { EXPENSE_KINDS, MARKETPLACES, money, percent, pieces, plural, shortDate } from '../format';
import { periodLabel, type Range } from '../period/period';
import { Dialog } from '../ui/Dialog';
import { LoadError } from '../ui/LoadError';
import { METRICS, type Metric, type Scope } from './metric';

export interface SalesPanelProps {
  metric: Metric;
  scope: Scope;
  period: Range;
  /** Показать одну продажу, если цифру нажали в списке операций. */
  saleId?: number;
  onClose: () => void;
}

const KINDS = Object.keys(EXPENSE_KINDS) as ExpenseKind[];
const isKind = (metric: Metric): metric is ExpenseKind => metric in EXPENSE_KINDS;

export function SalesPanel({ metric, scope, period, saleId, onClose }: SalesPanelProps) {
  const { productId, marketplace } = scope;
  const { data, error, retry } = useQuery<ReportDetails>(
    withParams('/api/report/details', { from: period.from, to: period.to, productId, marketplace }),
  );
  const where = [scope.productName, marketplace && MARKETPLACES[marketplace]].filter(Boolean).join(', ');
  const subtitle = `${where || 'Все товары и площадки'}, ${periodLabel(period)}`;

  const sale = saleId === undefined ? undefined : data?.sales.find((s) => s.id === saleId);
  const sales = saleId === undefined ? (data?.sales ?? []) : sale ? [sale] : [];
  const totals = saleId === undefined ? data?.totals : sale;

  return (
    <Dialog variant="panel" title={METRICS[metric]} subtitle={subtitle} onClose={onClose}>
      {error ? (
        <LoadError error={error} onRetry={retry} />
      ) : !data ? (
        <p className="soft" role="status">
          Загружаем расчёт…
        </p>
      ) : !totals || sales.length === 0 ? (
        <p>Продаж нет.</p>
      ) : (
        <>
          <ol className="entries">
            {sales.map((s) => (
              <li key={s.id}>
                <SaleEntry sale={s} metric={metric} />
              </li>
            ))}
          </ol>
          <div className="sum">
            {(metric === 'profit' || metric === 'margin') && (
              <p className="soft">
                {money(totals.revenue)} − {money(totals.cogs)} − {money(totals.expenses)} = {money(totals.profit)}
              </p>
            )}
            {metric === 'margin' && (
              <p className="soft">
                {money(totals.profit)} ÷ {money(totals.revenue)}
              </p>
            )}
            <Line
              strong
              label={`Итого, ${plural(sales.length, 'продажа', 'продажи', 'продаж')}`}
              value={
                metric === 'margin'
                  ? percent(totals.margin)
                  : money(isKind(metric) ? sales.reduce((sum, s) => sum + s.expensesByKind[metric], 0) : totals[metric])
              }
              loss={(metric === 'profit' || metric === 'margin') && totals.profit < 0}
            />
          </div>
        </>
      )}
    </Dialog>
  );
}

function SaleEntry({ sale, metric }: { sale: SaleDetails; metric: Metric }) {
  const all = metric === 'profit' || metric === 'margin';
  return (
    <>
      <h3>
        {shortDate(sale.date)}, {MARKETPLACES[sale.marketplace]}, {sale.productName}
      </h3>
      {(all || metric === 'revenue') && (
        <Line
          label="Выручка"
          how={`${pieces(sale.qty)} × ${money(sale.unitPrice)}`}
          value={money(sale.revenue)}
        />
      )}
      {all && <Line label="Себестоимость" value={money(-sale.cogs)} />}
      {(all || metric === 'cogs') &&
        sale.allocations.map((lot) => (
          <Line
            key={lot.purchaseId}
            sub={all}
            label={`Партия ${shortDate(lot.purchaseDate)}:`}
            how={`${pieces(lot.qty)} × ${money(lot.unitCost)}`}
            value={money(lot.cost)}
          />
        ))}
      {metric === 'cogs' && <Line strong label="Себестоимость" value={money(sale.cogs)} />}
      {all && <Line label="Расходы" value={money(-sale.expenses)} />}
      {(all || metric === 'expenses') &&
        KINDS.map((kind) => (
          <Line key={kind} sub={all} label={EXPENSE_KINDS[kind]} value={money(sale.expensesByKind[kind])} />
        ))}
      {metric === 'expenses' && <Line strong label="Расходы" value={money(sale.expenses)} />}
      {isKind(metric) && <Line label={EXPENSE_KINDS[metric]} value={money(sale.expensesByKind[metric])} />}
      {all && <Line strong label="Прибыль" value={money(sale.profit)} loss={sale.profit < 0} />}
    </>
  );
}

interface LineProps {
  label: string;
  /** Как получена сумма: количество × цена. */
  how?: string;
  value: string;
  strong?: boolean;
  /** Слагаемое строки, стоящей выше. */
  sub?: boolean;
  loss?: boolean;
}

export function Line({ label, how, value, strong, sub, loss }: LineProps) {
  return (
    <p className={`line${strong ? ' strong' : ''}${sub ? ' sub' : ''}`}>
      <span>
        {label}
        {how && <span className="soft"> {how}</span>}
      </span>
      <span className={loss ? 'num loss' : 'num'}>{value}</span>
    </p>
  );
}
