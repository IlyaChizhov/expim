import { Inject, Injectable } from '@nestjs/common';
import type { CreatePurchase, CreateSale, Operation } from '../../../shared/contract';
import { DatabaseService } from '../database/database.service';
import type { PeriodQuery } from '../reports/report.query';

type Purchase = Omit<Extract<Operation, { type: 'purchase' }>, 'type'>;
export type SaleCost = Pick<Extract<Operation, { type: 'sale' }>, 'id' | 'date' | 'productName' | 'marketplace'> & {
  cogs: number;
};

@Injectable()
export class OperationsRepository {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {}

  purchases({ from, to }: PeriodQuery): Purchase[] {
    return this.db.all<Purchase>(
      `SELECT p.id, p.received_on AS date, p.product_id AS productId, pr.name AS productName,
              p.qty, p.unit_cost_kop AS unitPrice, p.qty * p.unit_cost_kop AS total
       FROM purchases p
       JOIN products pr ON pr.id = p.product_id
       WHERE (@from IS NULL OR p.received_on >= @from) AND (@to IS NULL OR p.received_on <= @to)`,
      { from: from ?? null, to: to ?? null },
    );
  }

  /** Себестоимость уже рассчитанных продаж товара. */
  saleCosts(productId: number): SaleCost[] {
    return this.db.all<SaleCost>(
      `SELECT s.id, s.sold_on AS date, pr.name AS productName, s.marketplace,
              SUM(a.qty * p.unit_cost_kop) AS cogs
       FROM sales s
       JOIN products pr ON pr.id = s.product_id
       JOIN fifo_allocations a ON a.sale_id = s.id
       JOIN purchases p ON p.id = a.purchase_id
       WHERE s.product_id = @productId
       GROUP BY s.id
       ORDER BY s.sold_on, s.id`,
      { productId },
    );
  }

  insertPurchase(productId: number, { date, qty, unitCost }: Pick<CreatePurchase, 'date' | 'qty' | 'unitCost'>): number {
    return this.db.insert(
      `INSERT INTO purchases (product_id, received_on, qty, unit_cost_kop)
       VALUES (@productId, @date, @qty, @unitCost)`,
      { productId, date, qty, unitCost },
    );
  }

  insertSale({ productId, date, marketplace, qty, unitPrice, commission, logistics, ads }: CreateSale): number {
    const saleId = this.db.insert(
      `INSERT INTO sales (product_id, marketplace, sold_on, qty, unit_price_kop)
       VALUES (@productId, @marketplace, @date, @qty, @unitPrice)`,
      { productId, marketplace, date, qty, unitPrice },
    );
    for (const [kind, amount] of Object.entries({ commission, logistics, ads })) {
      this.db.insert('INSERT INTO expenses (sale_id, kind, amount_kop) VALUES (@saleId, @kind, @amount)', {
        saleId, kind, amount,
      });
    }
    return saleId;
  }

  clear(): void {
    for (const table of ['fifo_allocations', 'expenses', 'sales', 'purchases', 'products']) {
      this.db.run(`DELETE FROM ${table}`);
    }
  }
}
