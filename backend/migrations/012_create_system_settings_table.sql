CREATE TABLE IF NOT EXISTS system_settings (
  setting_id SERIAL PRIMARY KEY,
  setting_key VARCHAR(255) NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  setting_type VARCHAR(50),
  setting_description TEXT,
  setting_category VARCHAR(100),
  setting_is_sensitive BOOLEAN DEFAULT FALSE,
  setting_updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  setting_updated_by_admin_id INTEGER,
  
  FOREIGN KEY (setting_updated_by_admin_id) REFERENCES users(user_id) ON DELETE SET NULL
);

-- Create index
CREATE INDEX idx_setting_key ON system_settings(setting_key);
CREATE INDEX idx_setting_category ON system_settings(setting_category);

-- Insert default settings
INSERT INTO system_settings (setting_key, setting_value, setting_type, setting_description, setting_category) VALUES
('fraud_score_threshold_warning', '40', 'integer', 'Fraud score threshold for warning action', 'fraud'),
('fraud_score_threshold_suspension', '70', 'integer', 'Fraud score threshold for suspension', 'fraud'),
('merchant_verification_auto_approve', 'false', 'boolean', 'Auto-approve verified merchants', 'merchant'),
('price_history_retention_days', '365', 'integer', 'Days to retain price history', 'pricing'),
('login_attempt_limit', '5', 'integer', 'Max failed login attempts before account lock', 'security'),
('session_timeout_minutes', '30', 'integer', 'Session timeout in minutes', 'security'),
('enable_price_scraping', 'false', 'boolean', 'Enable Jumia price scraping', 'scraping'),
('email_notifications_enabled', 'true', 'boolean', 'Enable email notifications', 'notifications'),
('max_product_images_per_product', '5', 'integer', 'Maximum product images allowed', 'products'),
('max_upload_size_mb', '5', 'integer', 'Maximum file upload size in MB', 'uploads')
ON CONFLICT (setting_key) DO NOTHING;

COMMENT ON TABLE system_settings IS 'Centralized configuration for system behavior';
COMMENT ON COLUMN system_settings.setting_is_sensitive IS 'TRUE for sensitive settings (API keys, passwords)';