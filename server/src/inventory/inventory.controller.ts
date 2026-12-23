import { Controller, Get, Inject, Query } from '@nestjs/common';
import type { StockLot } from '../../../shared/contract';
import { InventoryService } from './inventory.service';
import { LotsQuery } from './lots.query';

@Controller('stock')
export class InventoryController {
  constructor(@Inject(InventoryService) private readonly inventory: InventoryService) {}

  @Get('lots')
  lots(@Query() { asOf, productId }: LotsQuery): StockLot[] {
    return this.inventory.lots(asOf, productId);
  }
}
