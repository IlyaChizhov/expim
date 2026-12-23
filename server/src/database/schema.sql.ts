export const SCHEMA = `
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS purchases (
  id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id),
  received_on TEXT NOT NULL,
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_cost_kop INTEGER NOT NULL CHECK (unit_cost_kop > 0)
);
CREATE TABLE IF NOT EXISTS sales (
  id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id),
  marketplace TEXT NOT NULL CHECK (marketplace IN ('ozon', 'wb')),
  sold_on TEXT NOT NULL,
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_price_kop INTEGER NOT NULL CHECK (unit_price_kop > 0)
);
CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY,
  sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('commission', 'logistics', 'ads')),
  amount_kop INTEGER NOT NULL CHECK (amount_kop >= 0),
  UNIQUE (sale_id, kind)
);
CREATE TABLE IF NOT EXISTS fifo_allocations (
  sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  purchase_id INTEGER NOT NULL REFERENCES purchases(id),
  qty INTEGER NOT NULL CHECK (qty > 0),
  PRIMARY KEY (sale_id, purchase_id)
);
CREATE INDEX IF NOT EXISTS idx_purchases_product ON purchases(product_id, received_on);
CREATE INDEX IF NOT EXISTS idx_sales_product ON sales(product_id, sold_on);
CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(sold_on);
CREATE INDEX IF NOT EXISTS idx_allocations_purchase ON fifo_allocations(purchase_id);
`;
