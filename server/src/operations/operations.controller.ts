import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Post, Query } from '@nestjs/common';
import type { Operation, OperationResult } from '../../../shared/contract';
import { CreatePurchaseDto, CreateSaleDto, OperationsQuery } from './operations.dto';
import { OperationsService } from './operations.service';
import { SeedService } from './seed.service';

@Controller()
export class OperationsController {
  constructor(
    @Inject(OperationsService) private readonly operations: OperationsService,
    @Inject(SeedService) private readonly seed: SeedService,
  ) {}

  @Get('operations')
  list(@Query() filter: OperationsQuery): Operation[] {
    return this.operations.list(filter);
  }

  @Post('purchases')
  createPurchase(@Body() dto: CreatePurchaseDto): OperationResult {
    return this.operations.createPurchase(dto);
  }

  @Post('sales')
  createSale(@Body() dto: CreateSaleDto): OperationResult {
    return this.operations.createSale(dto);
  }

  @Post('reset')
  @HttpCode(HttpStatus.NO_CONTENT)
  reset(): void {
    this.seed.reset();
  }
}
