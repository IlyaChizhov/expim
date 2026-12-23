import { useState } from 'react';
import { useQuery, withParams, type OperationResult, type Report } from './api';
import { LotsPanel } from './details/LotsPanel';
import type { OpenDetails } from './details/metric';
import { SalesPanel, type SalesPanelProps } from './details/SalesPanel';
import { PurchaseForm } from './forms/PurchaseForm';
import { SaleForm } from './forms/SaleForm';
import { Operations } from './operations/Operations';
import { ResetData } from './operations/ResetData';
import { SavedStatus, type Saved } from './operations/SavedStatus';
import { isReversed, presetPeriod } from './period/period';
import { PeriodControl } from './period/PeriodControl';
import { Expenses } from './report/Expenses';
import { ProductsTable } from './report/ProductsTable';
import { EmptyResult, Result } from './report/Result';
import { StockSection } from './report/StockSection';
import { LoadError } from './ui/LoadError';

type Open =
  | ({ view: 'sales' } & Omit<SalesPanelProps, 'onClose'>)
  | { view: 'lots'; asOf: string; productId?: number; productName?: string }
  | { view: 'purchase' }
  | { view: 'sale' };

export function App() {
  const [period, setPeriod] = useState(() => presetPeriod('all'));
  const [version, setVersion] = useState(0);
  const [open, setOpen] = useState<Open | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);

  const validPeriod = isReversed(period) ? null : period;
  const {
    data: report,
    error,
    loading,
    retry,
  } = useQuery<Report>(validPeriod && withParams('/api/report', { from: period.from, to: period.to }), version);

  const showAll = () => setPeriod(presetPeriod('all'));
  const close = () => setOpen(null);
  // Период берётся из самого отчёта: расчёт откроется за те же даты, что и цифра на экране.
  const openDetails: OpenDetails = (metric, scope = {}) =>
    report && setOpen({ view: 'sales', metric, scope, period: report.period });

  function onSaved(type: Saved['type'], date: string, result: OperationResult) {
    setSaved({ type, date, result });
    setOpen(null);
    setVersion((n) => n + 1);
    scrollTo({ top: 0 });
  }

  return (
    <>
      <header className="hero">
        <div className="in">
          <div className="top">
            <h1>
              EXPIM <span>прибыль и остатки</span>
            </h1>
            <nav aria-label="Материалы">
              <a href="/architecture/">Архитектура</a>
              <a href="/answers/">Ответы</a>
            </nav>
          </div>
          <div className="controls">
            <PeriodControl period={period} onChange={setPeriod} />
            <div className="actions">
              <button type="button" className="ghost" onClick={() => setOpen({ view: 'purchase' })}>
                Поступление
              </button>
              <button type="button" className="gold" onClick={() => setOpen({ view: 'sale' })}>
                Продажа
              </button>
            </div>
          </div>
          <div role="status">
            {saved && (
              <SavedStatus saved={saved} period={period} onShowAll={showAll} onClose={() => setSaved(null)} />
            )}
          </div>
          {error ? (
            <LoadError error={error} onRetry={retry} />
          ) : !report ? (
            <p className="result" role="status">
              Загружаем отчёт…
            </p>
          ) : report.rows.length === 0 ? (
            <EmptyResult report={report} onShowAll={showAll} />
          ) : (
            <Result report={report} busy={loading} onOpen={openDetails} />
          )}
        </div>
      </header>

      <main className="in">
        {!error && report && <ReportView report={report} busy={loading} onOpen={setOpen} openDetails={openDetails} />}
        {!error && (
          <Operations
            period={validPeriod}
            version={version}
            onOpenSale={(sale, metric) =>
              setOpen({
                view: 'sales',
                metric,
                scope: { productId: sale.productId, productName: sale.productName, marketplace: sale.marketplace },
                period: { from: sale.date, to: sale.date },
                saleId: sale.id,
              })
            }
          />
        )}
      </main>

      <footer className="in">
        <ResetData
          onReset={() => {
            setSaved(null);
            setVersion((n) => n + 1);
          }}
        />
      </footer>

      {open?.view === 'sales' && <SalesPanel {...open} onClose={close} />}
      {open?.view === 'lots' && <LotsPanel {...open} onClose={close} />}
      {open?.view === 'purchase' && (
        <PurchaseForm onClose={close} onSaved={(date, result) => onSaved('purchase', date, result)} />
      )}
      {open?.view === 'sale' && <SaleForm onClose={close} onSaved={(date, result) => onSaved('sale', date, result)} />}
    </>
  );
}

interface ReportViewProps {
  report: Report;
  busy: boolean;
  onOpen: (open: Open) => void;
  openDetails: OpenDetails;
}

function ReportView({ report, busy, onOpen, openDetails }: ReportViewProps) {
  return (
    <div className="report" aria-busy={busy}>
      {report.rows.length > 0 && <ProductsTable report={report} onOpen={openDetails} />}
      <div className="columns">
        {report.rows.length > 0 && <Expenses report={report} onOpen={openDetails} />}
        <StockSection
          stock={report.stock}
          onOpen={(item) =>
            onOpen({
              view: 'lots',
              asOf: report.stock.asOf,
              productId: item?.productId,
              productName: item?.productName,
            })
          }
        />
      </div>
    </div>
  );
}
