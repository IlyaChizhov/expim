import { Inject, Injectable } from '@nestjs/common';
import type {
  Allocation, ExpenseKind, Marketplace, Report, ReportDetails, SaleDetails, Snapshot,
} from '../../../shared/contract';
import { sumTotals, Sums, toTotals } from '../common/money';
import { DatabaseService } from '../database/database.service';
import { InventoryService } from '../inventory/inventory.service';
import type { DetailsQuery, PeriodQuery } from './report.query';
import { REPORT_ALLOCATIONS_SQL, REPORT_SALES_SQL, REPORT_SQL } from './report.sql';

type ExpensesByKind = Record<ExpenseKind, number>;
type ReportSqlRow = Sums & ExpensesByKind & {
  productId: number; productName: string; marketplace: Marketplace; qty: number;
};
type SaleSqlRow = ReportSqlRow & { id: number; date: string; unitPrice: number };

@Injectable()
export class ReportsService {
  constructor(
    @Inject(DatabaseService) private readonly db: DatabaseService,
    @Inject(InventoryService) private readonly inventory: InventoryService,
  ) {}

  report(period: PeriodQuery): Report {
    const rows = this.db.all<ReportSqlRow>(REPORT_SQL, sqlParams(period));
    const marketplaces = [...new Set(rows.map((row) => row.marketplace))].sort();
    return {
      period: { from: period.from ?? null, to: period.to ?? null },
      totals: sumTotals(rows),
      expensesByKind: {
        commission: sumOf(rows, 'commission'),
        logistics: sumOf(rows, 'logistics'),
        ads: sumOf(rows, 'ads'),
      },
      rows: rows.map(({ productId, productName, marketplace, qty, ...sums }) => ({
        productId, productName, marketplace, qty, ...toTotals(sums),
      })),
      byMarketplace: marketplaces.map((marketplace) => ({
        marketplace,
        ...sumTotals(rows.filter((row) => row.marketplace === marketplace)),
      })),
      stock: this.inventory.stock(period.to),
    };
  }

  details(filter: DetailsQuery): ReportDetails {
    const params = sqlParams(filter);
    const allocations = new Map<number, Allocation[]>();
    for (const { saleId, ...allocation } of this.db.all<Allocation & { saleId: number }>(REPORT_ALLOCATIONS_SQL, params)) {
      allocations.set(saleId, [...(allocations.get(saleId) ?? []), allocation]);
    }
    const sales = this.db.all<SaleSqlRow>(REPORT_SALES_SQL, params).map(
      ({ revenue, cogs, expenses, commission, logistics, ads, ...sale }): SaleDetails => ({
        ...sale,
        ...toTotals({ revenue, cogs, expenses }),
        expensesByKind: { commission, logistics, ads },
        allocations: allocations.get(sale.id) ?? [],
      }),
    );
    return { totals: sumTotals(sales), sales };
  }

  /** Итоги за всё время, их показываем до и после операции. */
  snapshot(): Snapshot {
    const rows = this.db.all<ReportSqlRow>(REPORT_SQL, sqlParams({}));
    return { ...sumTotals(rows), stockValue: this.inventory.stock().total };
  }
}

const sumOf = (rows: ReportSqlRow[], kind: ExpenseKind) => rows.reduce((sum, row) => sum + row[kind], 0);

const sqlParams = ({ from, to, productId, marketplace }: DetailsQuery) => ({
  from: from ?? null,
  to: to ?? null,
  productId: productId ?? null,
  marketplace: marketplace ?? null,
});
