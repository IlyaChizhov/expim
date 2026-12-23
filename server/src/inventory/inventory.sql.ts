/** Партии, поступившие к дате @asOf, и сколько из них списано продажами к этой же дате. */
export const STOCK_LOTS_SQL = `
WITH consumed AS (
  SELECT a.purchase_id, SUM(a.qty) AS qty
  FROM fifo_allocations a
  JOIN sales s ON s.id = a.sale_id
  WHERE s.sold_on <= @asOf
  GROUP BY a.purchase_id
)
SELECT
  p.id                                                AS purchaseId,
  p.product_id                                        AS productId,
  pr.name                                             AS productName,
  p.received_on                                       AS date,
  p.qty                                               AS received,
  COALESCE(c.qty, 0)                                  AS consumed,
  p.qty - COALESCE(c.qty, 0)                          AS left,
  p.unit_cost_kop                                     AS unitCost,
  (p.qty - COALESCE(c.qty, 0)) * p.unit_cost_kop      AS value
FROM purchases p
JOIN products pr ON pr.id = p.product_id
LEFT JOIN consumed c ON c.purchase_id = p.id
WHERE p.received_on <= @asOf
  AND (@productId IS NULL OR p.product_id = @productId)
ORDER BY p.product_id, p.received_on, p.id
`;

/**
 * Сколько товара можно продать на дату @date, не сломав уже записанные продажи:
 * минимум остатка на саму дату и на дату каждой более поздней продажи.
 */
export const MAX_SELLABLE_SQL = `
WITH days AS (
  SELECT @date AS day
  UNION
  SELECT sold_on FROM sales WHERE product_id = @productId AND sold_on > @date
)
SELECT MIN(
  (SELECT COALESCE(SUM(qty), 0) FROM purchases WHERE product_id = @productId AND received_on <= day)
  - (SELECT COALESCE(SUM(qty), 0) FROM sales WHERE product_id = @productId AND sold_on <= day)
) AS qty
FROM days
`;
