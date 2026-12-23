import { expect, test, type Page } from '@playwright/test';

const result = (page: Page) => page.getByRole('region', { name: /^Прибыль/ });
const stock = (page: Page) => page.getByRole('region', { name: 'Деньги в остатках' });
const dialog = (page: Page) => page.getByRole('dialog');

interface Totals {
  revenue: string;
  cogs: string;
  expenses: string;
  profit: string;
  margin: string;
}

async function expectTotals(page: Page, totals: Totals) {
  const steps = result(page).getByRole('listitem');
  await expect(steps).toHaveText([
    `Выручка${totals.revenue} ₽`,
    `− Себестоимость${totals.cogs} ₽`,
    `− Расходы${totals.expenses} ₽`,
    `= Прибыль${totals.profit} ₽`,
  ]);
  await expect(result(page).getByRole('button', { name: `Прибыль: ${totals.profit} ₽`, exact: true })).toBeVisible();
  await expect(result(page).getByRole('button', { name: `Маржа: ${totals.margin} %`, exact: true })).toBeVisible();
}

const expectStock = (page: Page, total: string) =>
  expect(stock(page).getByRole('button', { name: /^Стоимость всех остатков/ })).toHaveText(
    `Стоимость всех остатков: ${total} ₽`,
  );

async function addPurchase(page: Page, purchase: { date: string; product: string; qty: string; cost: string }) {
  await page.getByRole('button', { name: 'Поступление', exact: true }).click();
  const form = dialog(page);
  await form.getByLabel('Дата').fill(purchase.date);
  await form.getByLabel('Товар').selectOption({ label: purchase.product });
  await form.getByLabel('Количество').fill(purchase.qty);
  await form.getByLabel('Цена закупки').fill(purchase.cost);
  await form.getByRole('button', { name: 'Сохранить поступление' }).click();
}

async function addSale(
  page: Page,
  sale: { date: string; marketplace: string; product: string; qty: string; price: string; expenses: [string, string, string] },
) {
  await page.getByRole('button', { name: 'Продажа', exact: true }).click();
  const form = dialog(page);
  await form.getByLabel('Дата').fill(sale.date);
  await form.getByLabel('Площадка').selectOption({ label: sale.marketplace });
  await form.getByLabel('Товар').selectOption({ label: sale.product });
  await form.getByLabel('Количество').fill(sale.qty);
  await form.getByLabel('Цена продажи').fill(sale.price);
  await form.getByLabel('Комиссия').fill(sale.expenses[0]);
  await form.getByLabel('Логистика').fill(sale.expenses[1]);
  await form.getByLabel('Реклама').fill(sale.expenses[2]);
  await form.getByRole('button', { name: 'Сохранить продажу' }).click();
}

const ASSIGNMENT: Totals = { revenue: '6 900', cogs: '4 000', expenses: '1 290', profit: '1 610', margin: '23,3' };

test.beforeEach(async ({ page, request }) => {
  expect((await request.post('/api/reset')).ok()).toBe(true);
  await page.goto('/');
});

test('отчёт показывает контрольные цифры задания', async ({ page }) => {
  await expectTotals(page, ASSIGNMENT);
  await expectStock(page, '2 800');
});

test('поступление и продажа через формы пересчитывают отчёт', async ({ page }) => {
  await addPurchase(page, { date: '2026-12-08', product: 'Товар А', qty: '2', cost: '1100' });
  await expect(dialog(page)).toBeHidden();
  await expectTotals(page, ASSIGNMENT);
  await expectStock(page, '5 000');

  // По FIFO уходит последняя штука за 1 000 ₽ и одна новая за 1 100 ₽.
  await addSale(page, {
    date: '2026-12-09',
    marketplace: 'Wildberries',
    product: 'Товар А',
    qty: '2',
    price: '1500',
    expenses: ['300', '100', '50'],
  });
  await expect(dialog(page)).toBeHidden();
  await expectTotals(page, { revenue: '9 900', cogs: '6 100', expenses: '1 740', profit: '2 060', margin: '20,8' });
  await expectStock(page, '2 900');

  // Цифры пришли из базы, а не остались в памяти страницы.
  await page.reload();
  await expectTotals(page, { revenue: '9 900', cogs: '6 100', expenses: '1 740', profit: '2 060', margin: '20,8' });
});

test('поступление задним числом меняет себестоимость прошлых продаж', async ({ page }) => {
  await addPurchase(page, { date: '2026-12-02', product: 'Товар А', qty: '1', cost: '900' });
  await expect(dialog(page)).toBeHidden();
  await expect(page.getByText('Себестоимость 4 000 ₽ → 3 900 ₽')).toBeVisible();
  await expectTotals(page, { revenue: '6 900', cogs: '3 900', expenses: '1 290', profit: '1 710', margin: '24,8' });
  await expectStock(page, '3 800');

  await result(page).getByRole('button', { name: /Себестоимость/ }).click();
  const ozonSale = dialog(page).getByRole('listitem').filter({ hasText: '05.12, Ozon, Товар А' });
  await expect(ozonSale).toContainText('Партия 01.12: 1 шт. × 800 ₽');
  await expect(ozonSale).toContainText('Партия 02.12: 1 шт. × 900 ₽');
});

test('продажа сверх остатка отклоняется и ничего не меняет', async ({ page }) => {
  await addSale(page, {
    date: '2026-12-08',
    marketplace: 'Ozon',
    product: 'Товар А',
    qty: '2',
    price: '1500',
    expenses: ['0', '0', '0'],
  });
  const qty = dialog(page).getByLabel('Количество');
  await expect(qty).toHaveAttribute('aria-invalid', 'true');
  await expect(qty).toHaveAccessibleDescription(/1 шт/);

  await page.reload();
  await expectTotals(page, ASSIGNMENT);
  await expectStock(page, '2 800');
});

test('детализация за период складывается в показатель', async ({ page }) => {
  await page.getByLabel('с', { exact: true }).fill('2026-12-06');
  await page.getByLabel('по', { exact: true }).fill('2026-12-07');
  await expectTotals(page, { revenue: '3 900', cogs: '2 200', expenses: '740', profit: '960', margin: '24,6' });

  await result(page).getByRole('button', { name: 'Прибыль: 960 ₽', exact: true }).click();
  const sales = dialog(page).getByRole('listitem');
  await expect(sales).toHaveCount(2);
  const profits = await sales.locator('.line.strong .num').allInnerTexts();
  const sum = profits.reduce((total, text) => total + Number(text.replace(/[^\d−]/g, '').replace('−', '-')), 0);
  expect(sum).toBe(960);
  await expect(dialog(page)).toContainText('3 900 ₽ − 2 200 ₽ − 740 ₽ = 960 ₽');
});
