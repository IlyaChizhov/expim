import { Inject, Injectable } from '@nestjs/common';
import type { Stock, StockItem, StockLot } from '../../../shared/contract';
import { today } from '../common/dates';
import { DatabaseService } from '../database/database.service';
import { allocateFifo } from './fifo';
import type { FifoPurchase, FifoSale } from './fifo.types';
import { MAX_SELLABLE_SQL, STOCK_LOTS_SQL } from './inventory.sql';

@Injectable()
export class InventoryService {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {}

  /**
   * Пересчитывает FIFO по всей истории товара: операция задним числом
   * может изменить себестоимость любой более поздней продажи.
   * Вызывать внутри транзакции: при нехватке товара бросает StockShortageError.
   */
  rebuild(productId: number): void {
    const params = { productId };
    const purchases = this.db.all<FifoPurchase>(
      'SELECT id, received_on AS date, qty FROM purchases WHERE product_id = @productId ORDER BY received_on, id',
      params,
    );
    const sales = this.db.all<FifoSale>(
      'SELECT id, sold_on AS date, qty FROM sales WHERE product_id = @productId ORDER BY sold_on, id',
      params,
    );
    const allocations = allocateFifo(purchases, sales);

    this.db.run(
      'DELETE FROM fifo_allocations WHERE sale_id IN (SELECT id FROM sales WHERE product_id = @productId)',
      params,
    );
    for (const allocation of allocations) {
      this.db.run(
        'INSERT INTO fifo_allocations (sale_id, purchase_id, qty) VALUES (@saleId, @purchaseId, @qty)',
        allocation,
      );
    }
  }

  maxSellable(productId: number, date: string): number {
    return this.db.get<{ qty: number }>(MAX_SELLABLE_SQL, { productId, date })!.qty;
  }

  lots(asOf = today(), productId?: number): StockLot[] {
    return this.db.all<StockLot>(STOCK_LOTS_SQL, { asOf, productId: productId ?? null });
  }

  /** Распроданный товар остаётся в списке с нулём: это повод его докупить. */
  stock(asOf = today()): Stock {
    const items = new Map<number, StockItem>();
    for (const { productId, productName, left, value } of this.lots(asOf)) {
      const item = items.get(productId) ?? { productId, productName, qty: 0, value: 0 };
      item.qty += left;
      item.value += value;
      items.set(productId, item);
    }
    const list = [...items.values()];
    return { asOf, total: list.reduce((sum, item) => sum + item.value, 0), items: list };
  }
}
