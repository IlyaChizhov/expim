import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { InventoryModule } from '../inventory/inventory.module';
import { ReportsModule } from '../reports/reports.module';
import { OperationsController } from './operations.controller';
import { OperationsRepository } from './operations.repository';
import { OperationsService } from './operations.service';
import { SeedService } from './seed.service';

@Module({
  imports: [CatalogModule, InventoryModule, ReportsModule],
  controllers: [OperationsController],
  providers: [OperationsService, OperationsRepository, SeedService],
})
export class OperationsModule {}
