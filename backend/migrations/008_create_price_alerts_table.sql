/**
 * Price Alerts Table
 * Consumer price watches
 */

CREATE TABLE IF NOT EXISTS price_alerts (
  alert_id SERIAL PRIMARY KEY,
  alert_user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  alert_product_id INTEGER NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
  alert_target_price DECIMAL(10,2) NOT NULL CHECK (alert_target_price > 0),
  alert_created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  alert_is_active BOOLEAN DEFAULT true
);

-- Indexes
CREATE INDEX idx_alert_user_id ON price_alerts(alert_user_id);
CREATE INDEX idx_alert_product_id ON price_alerts(alert_product_id);
CREATE INDEX idx_alert_is_active ON price_alerts(alert_is_active);

COMMENT ON TABLE price_alerts IS 'Price alerts set by consumers';