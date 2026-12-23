import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { CatalogService } from '../catalog/catalog.service';
import { DatabaseService } from '../database/database.service';
import { SEED_PRODUCTS, SEED_PURCHASES, SEED_SALES } from '../database/seed.data';
import { InventoryService } from '../inventory/inventory.service';
import { OperationsRepository } from './operations.repository';

@Injectable()
export class SeedService implements OnModuleInit {
  constructor(
    @Inject(DatabaseService) private readonly db: DatabaseService,
    @Inject(CatalogService) private readonly catalog: CatalogService,
    @Inject(InventoryService) private readonly inventory: InventoryService,
    @Inject(OperationsRepository) private readonly operations: OperationsRepository,
  ) {}

  onModuleInit(): void {
    if (this.catalog.list().length === 0) this.reset();
  }

  /** Возвращает данные задания. Списания считает тот же FIFO, что и для обычных операций. */
  reset(): void {
    this.db.transaction(() => {
      this.operations.clear();
      const ids = new Map<string, number>(SEED_PRODUCTS.map((name) => [name, this.catalog.create(name)]));
      for (const { product, ...purchase } of SEED_PURCHASES) {
        this.operations.insertPurchase(ids.get(product)!, purchase);
      }
      for (const { product, ...sale } of SEED_SALES) {
        this.operations.insertSale({ ...sale, productId: ids.get(product)! });
      }
      for (const id of ids.values()) this.inventory.rebuild(id);
    });
  }
}
