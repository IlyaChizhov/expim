import type { ExpenseKind, Report } from '../api';
import type { OpenDetails } from '../details/metric';
import { EXPENSE_KINDS, money, percent, share } from '../format';
import { Figure } from '../ui/Figure';

export function Expenses({ report, onOpen }: { report: Report; onOpen: OpenDetails }) {
  const total = report.totals.expenses;
  const kinds = (Object.entries(report.expensesByKind) as [ExpenseKind, number][]).sort((a, b) => b[1] - a[1]);
  const [topKind, topValue] = kinds[0]!;

  return (
    <section aria-labelledby="expenses-title">
      <h2 id="expenses-title">Расходы</h2>
      {total === 0 ? (
        <p>Расходов в этом периоде нет.</p>
      ) : (
        <>
          <p className="lead">
            Самая большая статья: {EXPENSE_KINDS[topKind].toLowerCase()}, {percent(share(topValue, total))} расходов.
          </p>
          <ul className="bars">
            {kinds.map(([kind, value]) => (
              <li key={kind}>
                <span>{EXPENSE_KINDS[kind]}</span>
                <span className="soft num">{percent(share(value, total))}</span>
                <Figure label={EXPENSE_KINDS[kind]} onClick={() => onOpen(kind)}>
                  {money(value)}
                </Figure>
                <span className="bar" aria-hidden="true">
                  <span style={{ width: `${(value / total) * 100}%` }} />
                </span>
              </li>
            ))}
            <li className="total">
              <span>Итого</span>
              <Figure label="Все расходы" onClick={() => onOpen('expenses')}>
                {money(total)}
              </Figure>
            </li>
          </ul>
        </>
      )}
    </section>
  );
}
