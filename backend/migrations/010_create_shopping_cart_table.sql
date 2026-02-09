/**
 * Shopping Carts Table
 * Consumer shopping carts
 */

CREATE TABLE shopping_carts (
  cart_id SERIAL PRIMARY KEY,
  cart_user_id INTEGER NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  cart_created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  cart_updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  cart_total_price DECIMAL(10,2) DEFAULT 0.00,
  cart_item_count INTEGER DEFAULT 0
);

CREATE TABLE cart_items (
  item_id SERIAL PRIMARY KEY,
  item_cart_id INTEGER NOT NULL REFERENCES shopping_carts(cart_id) ON DELETE CASCADE,
  item_product_id INTEGER NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
  item_quantity INTEGER NOT NULL DEFAULT 1 CHECK (item_quantity > 0 AND item_quantity <= 100),
  item_unit_price DECIMAL(10,2) NOT NULL,
  item_added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (item_cart_id) REFERENCES shopping_carts(cart_id),
  FOREIGN KEY (item_product_id) REFERENCES products(product_id)
);

CREATE INDEX idx_cart_user_id ON shopping_carts(cart_user_id);
CREATE INDEX idx_cart_items_cart_id ON cart_items(item_cart_id);