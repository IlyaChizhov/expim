import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import type { CreatePurchase, CreateSale, Marketplace } from '../../../shared/contract';
import {
  EmptyAsAbsent, IntBetween, IsOperationDay, MAX_EXPENSE_KOP, MAX_PRICE_KOP, MAX_QTY, MoneyBetween,
} from '../common/validation';
import { PeriodQuery } from '../reports/report.query';

const NAME_MESSAGE = 'Название товара: от 1 до 100 символов';

/** Лишние пробелы и невидимые символы не должны заводить второй такой же товар. */
const cleanName = (name: string) => name.replace(/\p{Cf}/gu, '').replace(/\s+/g, ' ').trim();

export class CreatePurchaseDto implements CreatePurchase {
  @IsOperationDay()
  date: string;

  @IsOptional()
  @IntBetween(1, Number.MAX_SAFE_INTEGER, 'Товар')
  productId?: number;

  @Transform(({ value }) => (typeof value === 'string' ? cleanName(value) : value))
  @IsOptional()
  @IsString({ message: NAME_MESSAGE })
  @Length(1, 100, { message: NAME_MESSAGE })
  newProductName?: string;

  @IntBetween(1, MAX_QTY, 'Количество')
  qty: number;

  @MoneyBetween(1, MAX_PRICE_KOP, 'Цена закупки')
  unitCost: number;
}

export class CreateSaleDto implements CreateSale {
  @IsOperationDay()
  date: string;

  @IntBetween(1, Number.MAX_SAFE_INTEGER, 'Товар')
  productId: number;

  @IsIn(['ozon', 'wb'], { message: 'Площадка: ozon или wb' })
  marketplace: Marketplace;

  @IntBetween(1, MAX_QTY, 'Количество')
  qty: number;

  @MoneyBetween(1, MAX_PRICE_KOP, 'Цена продажи')
  unitPrice: number;

  @MoneyBetween(0, MAX_EXPENSE_KOP, 'Комиссия')
  commission: number;

  @MoneyBetween(0, MAX_EXPENSE_KOP, 'Логистика')
  logistics: number;

  @MoneyBetween(0, MAX_EXPENSE_KOP, 'Реклама')
  ads: number;
}

export class OperationsQuery extends PeriodQuery {
  @EmptyAsAbsent()
  @IsOptional()
  @IsIn(['purchase', 'sale'], { message: 'Тип операции: purchase или sale' })
  type?: 'purchase' | 'sale';
}
