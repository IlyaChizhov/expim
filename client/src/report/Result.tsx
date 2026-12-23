import type { CSSProperties } from 'react';
import type { Report, Totals } from '../api';
import { METRICS, type OpenDetails } from '../details/metric';
import { money, percent } from '../format';
import { periodLabel } from '../period/period';
import { Figure } from '../ui/Figure';

interface ResultProps {
  report: Report;
  busy: boolean;
  onOpen: OpenDetails;
}

export function Result({ report, busy, onOpen }: ResultProps) {
  const { totals, period } = report;
  const loss = totals.profit < 0;
  return (
    <section className="result" aria-labelledby="result-title" aria-busy={busy}>
      <div className="headline">
        <h2 id="result-title">Прибыль {periodLabel(period)}</h2>
        <p className="headline-value" style={{ '--length': money(totals.profit).length } as CSSProperties}>
          <Figure label="Прибыль" loss={loss} onClick={() => onOpen('profit')}>
            {money(totals.profit)}
          </Figure>
        </p>
        <p className="margin">
          <Figure label="Маржа" loss={loss} onClick={() => onOpen('margin')}>
            {percent(totals.margin)}
          </Figure>{' '}
          маржа, до налогов и общих расходов
        </p>
      </div>
      <Waterfall totals={totals} onOpen={onOpen} />
    </section>
  );
}

/** Как выручка превращается в прибыль: каждая полоса начинается там, где закончилась предыдущая. */
function Waterfall({ totals, onOpen }: { totals: Totals; onOpen: OpenDetails }) {
  const { revenue, cogs, expenses, profit } = totals;
  const afterCogs = revenue - cogs;
  const steps = [
    ['revenue', '', 0, revenue],
    ['cogs', '− ', afterCogs, revenue],
    ['expenses', '− ', profit, afterCogs],
    ['profit', '= ', Math.min(0, profit), Math.max(0, profit)],
  ] as const;
  const min = Math.min(0, afterCogs, profit);
  const width = Math.max(0, revenue) - min || 1;
  const position = (value: number) => `${((value - min) / width) * 100}%`;

  return (
    <ul className="waterfall">
      {steps.map(([metric, sign, start, end]) => (
        <li key={metric}>
          <button type="button" className={`step ${metric}`} onClick={() => onOpen(metric)}>
            <span className="step-name">
              <span aria-hidden="true">{sign}</span>
              {METRICS[metric]}
            </span>
            <span className="step-value">{money(totals[metric])}</span>
            <span className="step-track" aria-hidden="true">
              <span
                className={metric === 'profit' && profit < 0 ? 'negative' : undefined}
                style={{ left: position(start), right: `calc(100% - ${position(end)})` }}
              />
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Вместо результата, если в периоде не было продаж. */
export function EmptyResult({ report, onShowAll }: { report: Report; onShowAll: () => void }) {
  const { from, to } = report.period;
  return (
    <section className="result empty">
      <h2>За этот период продаж нет</h2>
      <p>
        Прибыль {periodLabel(report.period)}: {money(report.totals.profit)}, маржа {percent(report.totals.margin)}
      </p>
      {(from || to) && (
        <button type="button" className="gold" onClick={onShowAll}>
          Показать всё время
        </button>
      )}
    </section>
  );
}
