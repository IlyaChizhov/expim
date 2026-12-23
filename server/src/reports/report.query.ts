import { IsIn, IsOptional } from 'class-validator';
import type { Marketplace } from '../../../shared/contract';
import { EmptyAsAbsent, IntBetween, IsDay, NotBefore, QueryNumber } from '../common/validation';

export class PeriodQuery {
  @EmptyAsAbsent()
  @IsOptional()
  @IsDay()
  from?: string;

  @EmptyAsAbsent()
  @IsOptional()
  @IsDay()
  @NotBefore('from', 'Конец периода раньше начала')
  to?: string;
}

export class DetailsQuery extends PeriodQuery {
  @QueryNumber()
  @IsOptional()
  @IntBetween(1, Number.MAX_SAFE_INTEGER, 'Товар')
  productId?: number;

  @EmptyAsAbsent()
  @IsOptional()
  @IsIn(['ozon', 'wb'], { message: 'Площадка: ozon или wb' })
  marketplace?: Marketplace;
}
