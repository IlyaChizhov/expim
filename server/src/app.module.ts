import { Module } from '@nestjs/common';
import { CatalogModule } from './catalog/catalog.module';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { InventoryModule } from './inventory/inventory.module';
import { OperationsModule } from './operations/operations.module';
import { ReportsModule } from './reports/reports.module';

@Module({
  imports: [DatabaseModule, CatalogModule, InventoryModule, OperationsModule, ReportsModule, HealthModule],
})
export class AppModule {}
