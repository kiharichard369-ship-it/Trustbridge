/**
 * Cart Items Table
 * Products in shopping carts
 */

CREATE TABLE IF NOT EXISTS cart_items (
  item_id SERIAL PRIMARY KEY,
  item_cart_id INTEGER NOT NULL REFERENCES shopping_carts(cart_id) ON DELETE CASCADE,
  item_product_id INTEGER NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
  item_quantity INTEGER NOT NULL DEFAULT 1 CHECK (item_quantity > 0),
  item_unit_price DECIMAL(10,2) NOT NULL CHECK (item_unit_price > 0),
  item_added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_item_cart_id ON cart_items(item_cart_id);
CREATE INDEX idx_item_product_id ON cart_items(item_product_id);

-- Unique constraint: one product per cart
CREATE UNIQUE INDEX idx_cart_product_unique ON cart_items(item_cart_id, item_product_id);

COMMENT ON TABLE cart_items IS 'Items in consumer shopping carts';