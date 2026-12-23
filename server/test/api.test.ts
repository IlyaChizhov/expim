import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type {
  ApiError, CreatePurchase, CreateSale, Operation, OperationResult, Product, Report, ReportDetails, StockLot,
} from '../../shared/contract';
import { createApp } from '../src/create-app';

const RUB = 100;
const A = 1;
let app: INestApplication;
let base: string;

beforeAll(async () => {
  process.env.DB_PATH = ':memory:';
  app = await createApp();
  await app.listen(0);
  base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}/api`;
});
afterAll(() => app?.close());
beforeEach(async () => {
  expect((await fetch(`${base}/reset`, { method: 'POST' })).status).toBe(204);
});

async function get<T>(path: string, status = 200): Promise<T> {
  const response = await fetch(base + path);
  expect(response.status).toBe(status);
  return response.json() as Promise<T>;
}

async function post<T>(path: string, body: unknown, status = 201): Promise<T> {
  const response = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  const json = (await response.json()) as T;
  expect(response.status, JSON.stringify(json)).toBe(status);
  return json;
}

const purchase = (change: Partial<Record<keyof CreatePurchase, unknown>> = {}) => ({
  date: '2026-12-02', productId: A, qty: 1, unitCost: 900 * RUB, ...change,
});
const sale = (change: Partial<Record<keyof CreateSale, unknown>> = {}) => ({
  date: '2026-12-08', productId: A, marketplace: 'wb', qty: 1, unitPrice: 1500 * RUB,
  commission: 0, logistics: 0, ads: 0, ...change,
});
const everything = async () => ({
  products: await get<Product[]>('/products'),
  operations: await get<Operation[]>('/operations'),
  details: await get<ReportDetails>('/report/details'),
  lots: await get<StockLot[]>('/stock/lots'),
});

describe('отчёт', () => {
  it('сходится с ручным расчётом по заданию', async () => {
    const report = await get<Report>('/report');
    expect(report.totals).toEqual({
      revenue: 6900 * RUB, cogs: 4000 * RUB, expenses: 1290 * RUB, profit: 1610 * RUB, margin: 23.3,
    });
    expect(report.expensesByKind).toEqual({ commission: 690 * RUB, logistics: 270 * RUB, ads: 330 * RUB });
    expect(report.rows.map((row) => [row.productName, row.marketplace, row.profit / RUB])).toEqual([
      ['Товар Б', 'ozon', 760], ['Товар А', 'ozon', 650], ['Товар А', 'wb', 200],
    ]);
    expect(report.byMarketplace.map((row) => [row.marketplace, row.profit / RUB])).toEqual([['ozon', 1410], ['wb', 200]]);
    expect(report.stock.total).toBe(2800 * RUB);
    expect(report.stock.items.map((item) => [item.qty, item.value / RUB])).toEqual([[1, 1000], [3, 1800]]);
  });

  it('фильтр периода отбирает продажи, но FIFO считает по всей истории', async () => {
    const { totals } = await get<Report>('/report?from=2026-12-06&to=2026-12-07');
    expect(totals).toMatchObject({
      revenue: 3900 * RUB, cogs: 2200 * RUB, expenses: 740 * RUB, profit: 960 * RUB,
    });
  });

  it('остаток на дату в прошлом не видит более поздних операций', async () => {
    const { stock, totals } = await get<Report>('/report?to=2026-12-03');
    expect(stock).toMatchObject({ asOf: '2026-12-03', total: 3800 * RUB });
    expect(stock.items).toHaveLength(1);
    expect(totals).toMatchObject({ revenue: 0, margin: null });
  });

  it('раскрывает себестоимость продажи по партиям', async () => {
    const { sales, totals } = await get<ReportDetails>(`/report/details?productId=${A}&marketplace=ozon`);
    expect(sales).toHaveLength(1);
    expect(sales[0].allocations.map(({ purchaseDate, qty, cost }) => [purchaseDate, qty, cost / RUB])).toEqual([
      ['2026-12-01', 1, 800], ['2026-12-03', 1, 1000],
    ]);
    expect(totals.profit).toBe(650 * RUB);
  });
});

describe('новые операции', () => {
  it('закупка задним числом пересчитывает прошлые продажи', async () => {
    const result = await post<OperationResult>('/purchases', purchase());
    expect(result.before).toMatchObject({ profit: 1610 * RUB, stockValue: 2800 * RUB });
    expect(result.after).toMatchObject({ cogs: 3900 * RUB, profit: 1710 * RUB, stockValue: 3800 * RUB });
    expect(result.recalculatedSales).toEqual([
      { id: 1, date: '2026-12-05', productName: 'Товар А', marketplace: 'ozon' },
    ]);
    expect((await get<Report>('/report')).totals.cogs).toBe(3900 * RUB);
  });

  it('продажа уменьшает остаток и не числится среди пересчитанных', async () => {
    const result = await post<OperationResult>('/sales', sale({ commission: 100 * RUB }));
    expect(result.after).toMatchObject({ profit: (1610 + 400) * RUB, stockValue: 1800 * RUB });
    expect(result.recalculatedSales).toEqual([]);
  });

  it('отклонённая продажа ничего не меняет', async () => {
    const before = await everything();
    const error = await post<ApiError>('/sales', sale({ qty: 2 }), 422);
    expect(error).toMatchObject({ field: 'qty', available: 1 });
    expect(await everything()).toEqual(before);
  });

  it('продажа задним числом не может забрать товар у более поздней', async () => {
    const before = await everything();
    const error = await post<ApiError>('/sales', sale({ date: '2026-12-04', qty: 2 }), 422);
    expect(error).toMatchObject({ field: 'qty', available: 1 });
    expect(error.message).toContain('оставит без товара продажу от 06.12');
    expect(await everything()).toEqual(before);
    await post('/sales', sale({ date: '2026-12-04', qty: error.available }));
  });

  it.each([
    [200_000, 99_900, 50.1], // ровно 50,05%
    [100_000, 156_950, -57], // ровно −56,95%
  ])('маржа с точной половиной округляется от нуля: %i − %i', async (unitPrice, unitCost, margin) => {
    await post('/purchases', purchase({ productId: undefined, newProductName: 'Коврик', qty: 1, unitCost, date: '2026-12-08' }));
    const productId = (await get<Product[]>('/products')).at(-1)!.id;
    await post('/sales', sale({ productId, marketplace: 'wb', qty: 1, unitPrice, date: '2026-12-08', commission: 0, logistics: 0, ads: 0 }));
    const { rows } = await get<Report>('/report');
    expect(rows.find((row) => row.productId === productId)!.margin).toBe(margin);
  });

  it('закупка заводит новый товар, но не дубль', async () => {
    await post('/purchases', purchase({ productId: undefined, newProductName: '  Чехол ' }));
    expect((await get<Product[]>('/products')).at(-1)).toMatchObject({ sku: 'SKU-003', name: 'Чехол' });
    const error = await post<ApiError>('/purchases', purchase({ productId: undefined, newProductName: 'чЕХОЛ' }), 400);
    expect(error.field).toBe('newProductName');
    await post('/purchases', purchase({ productId: undefined, newProductName: 'Товар \u200b  А' }), 400);
    await post('/purchases', purchase({ productId: undefined, newProductName: '\u200b' }), 400);
  });
});

describe('проверка ввода', () => {
  it.each([
    ['/purchases', purchase({ date: '2026-02-30' }), 'date'],
    ['/purchases', purchase({ date: '2999-01-01' }), 'date'],
    ['/purchases', purchase({ qty: 0 }), 'qty'],
    ['/purchases', purchase({ qty: '1' }), 'qty'],
    ['/purchases', purchase({ unitCost: 10.5 }), 'unitCost'],
    ['/purchases', purchase({ unitCost: 1e15 }), 'unitCost'],
    ['/purchases', purchase({ productId: 99 }), 'productId'],
    ['/purchases', purchase({ productId: undefined }), 'productId'],
    ['/purchases', purchase({ newProductName: 'Чехол' }), 'productId'],
    ['/purchases', purchase({ productId: undefined, newProductName: '  ' }), 'newProductName'],
    ['/sales', sale({ productId: 99 }), 'productId'],
    ['/sales', sale({ marketplace: 'amazon' }), 'marketplace'],
    ['/sales', sale({ ads: undefined }), 'ads'],
    ['/sales', sale({ logistics: -1 }), 'logistics'],
  ])('%s %j', async (path, body, field) => {
    const error = await post<ApiError>(path, body, 400);
    expect(error.field).toBe(field);
    expect(error.message).toMatch(/[а-я]/);
  });

  it.each(['{', '[]', '[{}]', ''])('тело %j', async (body) => {
    expect((await post<ApiError>('/sales', body, 400)).message).toMatch(/[а-я]/);
  });

  it('границы периода и неизвестный адрес', async () => {
    expect(await get<ApiError>('/report?from=2026-12-07&to=2026-12-06', 400)).toMatchObject({ field: 'to' });
    expect(await get<ApiError>('/report?from=2026-13-01', 400)).toMatchObject({ field: 'from' });
    expect(await get<ApiError>('/nope', 404)).toEqual({ message: 'Адрес не найден' });
  });
});
