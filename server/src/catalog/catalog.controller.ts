import { Controller, Get, Inject } from '@nestjs/common';
import type { Product } from '../../../shared/contract';
import { CatalogService } from './catalog.service';

@Controller('products')
export class CatalogController {
  constructor(@Inject(CatalogService) private readonly catalog: CatalogService) {}

  @Get()
  list(): Product[] {
    return this.catalog.list();
  }
}
