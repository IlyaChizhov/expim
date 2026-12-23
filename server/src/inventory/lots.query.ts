import { IsOptional } from 'class-validator';
import { EmptyAsAbsent, IntBetween, IsDay, QueryNumber } from '../common/validation';

export class LotsQuery {
  @EmptyAsAbsent()
  @IsOptional()
  @IsDay()
  asOf?: string;

  @QueryNumber()
  @IsOptional()
  @IntBetween(1, Number.MAX_SAFE_INTEGER, 'Товар')
  productId?: number;
}
