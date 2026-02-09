/**
 * Price History Table
 * Tracks price changes over time
 */

CREATE TABLE IF NOT EXISTS price_history (
  price_id SERIAL PRIMARY KEY,
  price_product_id INTEGER NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
  price_amount DECIMAL(10,2) NOT NULL CHECK (price_amount > 0),
  price_platform_source VARCHAR(100) NOT NULL CHECK (price_platform_source IN ('trustbridge', 'jumia', 'kilimall', 'skygarden')),
  price_recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  price_is_promotional BOOLEAN DEFAULT false,
  price_discount_percentage DECIMAL(5,2)
);

-- Indexes for efficient querying
CREATE INDEX idx_price_product_id ON price_history(price_product_id);
CREATE INDEX idx_price_recorded_at ON price_history(price_recorded_at);
CREATE INDEX idx_price_platform_source ON price_history(price_platform_source);

COMMENT ON TABLE price_history IS 'Historical price tracking across platforms';
