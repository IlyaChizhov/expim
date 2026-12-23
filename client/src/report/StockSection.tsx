import type { Stock, StockItem } from '../api';
import { fullDate, money, pieces } from '../format';
import { Figure } from '../ui/Figure';

export function StockSection({ stock, onOpen }: { stock: Stock; onOpen: (item?: StockItem) => void }) {
  return (
    <section className="stock-section" aria-labelledby="stock-title">
      <h2 id="stock-title">Деньги в остатках</h2>
      <p className="lead">По цене закупки, на конец {fullDate(stock.asOf)}.</p>
      {stock.items.length === 0 ? (
        <p>На складе ничего нет.</p>
      ) : (
        <ul className="stock">
          {stock.items.map((item) => (
            <li key={item.productId}>
              <span>{item.productName}</span>
              <Figure label={`Остаток, ${item.productName}`} onClick={() => onOpen(item)}>
                {pieces(item.qty)}
              </Figure>
              <Figure label={`Стоимость остатка, ${item.productName}`} onClick={() => onOpen(item)}>
                {money(item.value)}
              </Figure>
            </li>
          ))}
          <li className="total">
            <span>Итого</span>
            <Figure label="Стоимость всех остатков" onClick={() => onOpen()}>
              {money(stock.total)}
            </Figure>
          </li>
        </ul>
      )}
    </section>
  );
}
