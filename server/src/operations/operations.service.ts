import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import type { Operation, OperationResult } from '../../../shared/contract';
import { CatalogService } from '../catalog/catalog.service';
import { ApiException } from '../common/api.exception';
import { formatDay } from '../common/dates';
import { DatabaseService } from '../database/database.service';
import { StockShortageError } from '../inventory/fifo';
import { InventoryService } from '../inventory/inventory.service';
import { ReportsService } from '../reports/reports.service';
import type { CreatePurchaseDto, CreateSaleDto, OperationsQuery } from './operations.dto';
import { OperationsRepository } from './operations.repository';

@Injectable()
export class OperationsService {
  constructor(
    @Inject(DatabaseService) private readonly db: DatabaseService,
    @Inject(CatalogService) private readonly catalog: CatalogService,
    @Inject(InventoryService) private readonly inventory: InventoryService,
    @Inject(ReportsService) private readonly reports: ReportsService,
    @Inject(OperationsRepository) private readonly operations: OperationsRepository,
  ) {}

  list({ from, to, type }: OperationsQuery): Operation[] {
    const purchases: Operation[] = type === 'sale' ? [] : this.operations
      .purchases({ from, to })
      .map((purchase) => ({ type: 'purchase', ...purchase }));
    const sales: Operation[] = type === 'purchase' ? [] : this.reports
      .details({ from, to })
      .sales.map(({ id, date, productId, productName, marketplace, qty, unitPrice, revenue, profit }) => ({
        type: 'sale', id, date, productId, productName, marketplace, qty, unitPrice, total: revenue, profit,
      }));
    // В пределах дня продажи выше закупок: товар сначала поступает, потом продаётся.
    return [...sales, ...purchases].sort(
      (a, b) => b.date.localeCompare(a.date) || b.type.localeCompare(a.type) || b.id - a.id,
    );
  }

  createPurchase(dto: CreatePurchaseDto): OperationResult {
    const { productId, newProductName } = dto;
    if ((productId == null) === (newProductName == null)) {
      throw new ApiException({ message: 'Выберите товар из списка или введите название нового', field: 'productId' });
    }
    return this.write(() => {
      const id = newProductName == null
        ? this.catalog.requireExisting(productId!)
        : this.catalog.create(newProductName);
      return { id: this.operations.insertPurchase(id, dto), productId: id };
    });
  }

  createSale(dto: CreateSaleDto): OperationResult {
    this.catalog.requireExisting(dto.productId);
    try {
      return this.write(() => ({ id: this.operations.insertSale(dto), productId: dto.productId }));
    } catch (error) {
      // К этому моменту транзакция уже откатилась, в базе только прежние операции.
      if (error instanceof StockShortageError) throw this.shortage(dto, error);
      throw error;
    }
  }

  private write(insert: () => { id: number; productId: number }): OperationResult {
    return this.db.transaction(() => {
      const before = this.reports.snapshot();
      const { id, productId } = insert();
      // Списаний у новой продажи ещё нет, поэтому здесь только прежние продажи.
      const oldCosts = this.operations.saleCosts(productId);
      this.inventory.rebuild(productId);
      const newCosts = new Map(this.operations.saleCosts(productId).map((sale) => [sale.id, sale.cogs]));
      return {
        id,
        before,
        after: this.reports.snapshot(),
        recalculatedSales: oldCosts
          .filter((sale) => sale.cogs !== newCosts.get(sale.id))
          .map(({ cogs, ...sale }) => sale),
      };
    });
  }

  private shortage(sale: CreateSaleDto, error: StockShortageError): ApiException {
    const available = this.inventory.maxSellable(sale.productId, sale.date);
    const day = formatDay(sale.date);
    // Новая продажа списывается последней за свой день, поэтому более поздняя дата
    // означает, что товара не хватило уже записанной продаже.
    const reason = error.date > sale.date
      ? `Продажа задним числом оставит без товара продажу от ${formatDay(error.date, sale.date)}.`
      : `На ${day} не хватает товара.`;
    const advice = available > 0
      ? `Можно продать не больше ${available} шт.`
      : `Свободного товара на ${day} нет.`;
    return new ApiException(
      { message: `${reason} ${advice}`, field: 'qty', available },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
}
