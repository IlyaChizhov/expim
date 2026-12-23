import type { Marketplace } from '../../../shared/contract';

// Данные из задания. Год там не указан, принят 2026. Деньги в копейках.
export const SEED_PRODUCTS = ['Товар А', 'Товар Б'] as const;

type SeedProduct = (typeof SEED_PRODUCTS)[number];

export const SEED_PURCHASES: { product: SeedProduct; date: string; qty: number; unitCost: number }[] = [
  { product: 'Товар А', date: '2026-12-01', qty: 1, unitCost: 80_000 },
  { product: 'Товар А', date: '2026-12-03', qty: 3, unitCost: 100_000 },
  { product: 'Товар Б', date: '2026-12-04', qty: 5, unitCost: 60_000 },
];

export const SEED_SALES: {
  product: SeedProduct;
  date: string;
  marketplace: Marketplace;
  qty: number;
  unitPrice: number;
  commission: number;
  logistics: number;
  ads: number;
}[] = [
  { product: 'Товар А', date: '2026-12-05', marketplace: 'ozon', qty: 2, unitPrice: 150_000, commission: 30_000, logistics: 10_000, ads: 15_000 },
  { product: 'Товар А', date: '2026-12-06', marketplace: 'wb', qty: 1, unitPrice: 150_000, commission: 15_000, logistics: 5_000, ads: 10_000 },
  { product: 'Товар Б', date: '2026-12-07', marketplace: 'ozon', qty: 2, unitPrice: 120_000, commission: 24_000, logistics: 12_000, ads: 8_000 },
];
