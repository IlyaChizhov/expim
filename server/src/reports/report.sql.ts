/**
 * Общая часть запросов: продажи выбранного периода, у каждой ровно одна строка
 * себестоимости и одна строка расходов. Списания и расходы сворачиваются до
 * соединения: если соединить их напрямую, строки перемножатся и суммы вырастут.
 */
const SALE_FACTS = `
period_sales AS (
  SELECT id, product_id, marketplace, sold_on, qty, unit_price_kop
  FROM sales
  WHERE (@from IS NULL OR sold_on >= @from)
    AND (@to IS NULL OR sold_on <= @to)
    AND (@productId IS NULL OR product_id = @productId)
    AND (@marketplace IS NULL OR marketplace = @marketplace)
),
sale_costs AS (
  SELECT a.sale_id, SUM(a.qty * p.unit_cost_kop) AS cogs
  FROM fifo_allocations a
  JOIN purchases p ON p.id = a.purchase_id
  WHERE a.sale_id IN (SELECT id FROM period_sales)
  GROUP BY a.sale_id
),
sale_expenses AS (
  SELECT
    sale_id,
    SUM(CASE WHEN kind = 'commission' THEN amount_kop ELSE 0 END) AS commission,
    SUM(CASE WHEN kind = 'logistics' THEN amount_kop ELSE 0 END)  AS logistics,
    SUM(CASE WHEN kind = 'ads' THEN amount_kop ELSE 0 END)        AS ads,
    SUM(amount_kop)                                               AS expenses
  FROM expenses
  WHERE sale_id IN (SELECT id FROM period_sales)
  GROUP BY sale_id
),
sale_facts AS (
  SELECT
    s.id, s.product_id, pr.name AS product_name, s.marketplace, s.sold_on, s.qty, s.unit_price_kop,
    s.qty * s.unit_price_kop   AS revenue,
    COALESCE(c.cogs, 0)        AS cogs,
    COALESCE(e.commission, 0)  AS commission,
    COALESCE(e.logistics, 0)   AS logistics,
    COALESCE(e.ads, 0)         AS ads,
    COALESCE(e.expenses, 0)    AS expenses
  FROM period_sales s
  JOIN products pr ON pr.id = s.product_id
  LEFT JOIN sale_costs c ON c.sale_id = s.id
  LEFT JOIN sale_expenses e ON e.sale_id = s.id
)`;

/** Главный отчёт: товар и площадка, самые прибыльные сверху. */
export const REPORT_SQL = `
WITH ${SALE_FACTS}
SELECT
  product_id        AS productId,
  product_name      AS productName,
  marketplace,
  SUM(qty)          AS qty,
  SUM(revenue)      AS revenue,
  SUM(cogs)         AS cogs,
  SUM(commission)   AS commission,
  SUM(logistics)    AS logistics,
  SUM(ads)          AS ads,
  SUM(expenses)     AS expenses
FROM sale_facts
GROUP BY product_id, product_name, marketplace
ORDER BY SUM(revenue - cogs - expenses) DESC, product_id, marketplace
`;

/** Продажи, из которых сложился отчёт. */
export const REPORT_SALES_SQL = `
WITH ${SALE_FACTS}
SELECT
  id, sold_on AS date, product_id AS productId, product_name AS productName, marketplace,
  qty, unit_price_kop AS unitPrice, revenue, cogs, commission, logistics, ads, expenses
FROM sale_facts
ORDER BY sold_on, id
`;

/** Партии, из которых списаны эти продажи. */
export const REPORT_ALLOCATIONS_SQL = `
WITH ${SALE_FACTS}
SELECT
  a.sale_id                 AS saleId,
  p.id                      AS purchaseId,
  p.received_on             AS purchaseDate,
  a.qty,
  p.unit_cost_kop           AS unitCost,
  a.qty * p.unit_cost_kop   AS cost
FROM fifo_allocations a
JOIN sale_facts s ON s.id = a.sale_id
JOIN purchases p ON p.id = a.purchase_id
ORDER BY p.received_on, p.id
`;
