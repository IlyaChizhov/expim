import { useQuery, withParams, type StockLot } from '../api';
import { fullDate, money, pieces, shortDate } from '../format';
import { Dialog } from '../ui/Dialog';
import { LoadError } from '../ui/LoadError';
import { Line } from './SalesPanel';

interface Props {
  asOf: string;
  productId?: number;
  productName?: string;
  onClose: () => void;
}

export function LotsPanel({ asOf, productId, productName, onClose }: Props) {
  const { data: lots, error, retry } = useQuery<StockLot[]>(withParams('/api/stock/lots', { asOf, productId }));
  const sum = (field: 'left' | 'value') => (lots ?? []).reduce((total, lot) => total + lot[field], 0);

  return (
    <Dialog
      variant="panel"
      title="Деньги в остатках"
      subtitle={`${productName ?? 'Все товары'}, на конец ${fullDate(asOf)}`}
      onClose={onClose}
    >
      {error ? (
        <LoadError error={error} onRetry={retry} />
      ) : !lots ? (
        <p className="soft" role="status">
          Загружаем партии…
        </p>
      ) : lots.length === 0 ? (
        <p>Поступлений до этой даты нет.</p>
      ) : (
        <>
          <ol className="entries">
            {lots.map((lot) => (
              <li key={lot.purchaseId}>
                <h3>
                  Партия {shortDate(lot.date)}, {lot.productName}
                </h3>
                <Line label="Поступило" value={pieces(lot.received)} />
                <Line label="Продано" value={pieces(lot.consumed)} />
                <Line
                  strong
                  label="Осталось"
                  how={`${pieces(lot.left)} × ${money(lot.unitCost)}`}
                  value={money(lot.value)}
                />
              </li>
            ))}
          </ol>
          <div className="sum">
            <Line strong label={`Итого, ${pieces(sum('left'))}`} value={money(sum('value'))} />
          </div>
        </>
      )}
    </Dialog>
  );
}
