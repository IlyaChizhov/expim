import type { CSSProperties } from 'react';
import type { Report } from '../api';
import type { OpenDetails } from '../details/metric';
import { money, percent } from '../format';
import { periodLabel } from '../period/period';
import { Figure } from '../ui/Figure';

export function Result({ report, onOpen }: { report: Report; onOpen: OpenDetails }) {
  const { totals, period } = report;
  const loss = totals.profit < 0;
  return (
    <section className="result" aria-labelledby="result-title">
      <div>
        <h2 id="result-title">Прибыль {periodLabel(period)}</h2>
        <p className="profit" style={{ '--length': money(totals.profit).length } as CSSProperties}>
          <Figure label="Прибыль" loss={loss} onClick={() => onOpen('profit')}>
            {money(totals.profit)}
          </Figure>
        </p>
        <p>
          Маржа{' '}
          <Figure label="Маржа" loss={loss} onClick={() => onOpen('margin')}>
            {percent(totals.margin)}
          </Figure>
        </p>
        <p className="soft">До налогов и общих расходов</p>
      </div>
      <div className="equation">
        <Term name="Выручка" value={totals.revenue} onClick={() => onOpen('revenue')} />
        <span className="sign">−</span>
        <Term name="Себестоимость" value={totals.cogs} onClick={() => onOpen('cogs')} />
        <span className="sign">−</span>
        <Term name="Расходы" value={totals.expenses} onClick={() => onOpen('expenses')} />
      </div>
    </section>
  );
}

function Term({ name, value, onClick }: { name: string; value: number; onClick: () => void }) {
  return (
    <div className="term">
      <span className="soft" aria-hidden="true">
        {name}
      </span>
      <Figure label={name} onClick={onClick}>
        {money(value)}
      </Figure>
    </div>
  );
}

/** Вместо результата, если в периоде не было продаж. */
export function EmptyResult({ report, onShowAll }: { report: Report; onShowAll: () => void }) {
  const { from, to } = report.period;
  return (
    <section className="empty">
      <h2>За этот период продаж нет</h2>
      <p>
        Прибыль {periodLabel(report.period)}: {money(report.totals.profit)}, маржа {percent(report.totals.margin)}
      </p>
      {(from || to) && (
        <button type="button" className="primary" onClick={onShowAll}>
          Показать всё время
        </button>
      )}
    </section>
  );
}
