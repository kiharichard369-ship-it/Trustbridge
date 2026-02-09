ALTER TABLE merchant_profiles
ADD COLUMN IF NOT EXISTS merchant_admin_notes TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS merchant_last_admin_action TIMESTAMP DEFAULT NULL,
ADD COLUMN IF NOT EXISTS merchant_suspension_reason TEXT DEFAULT NULL;

-- Add columns to fraud_flags for resolution tracking
ALTER TABLE fraud_flags
ADD COLUMN IF NOT EXISTS fraud_resolution_notes TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS fraud_is_resolved BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS fraud_resolution_date TIMESTAMP DEFAULT NULL;

-- Add columns to users for admin tracking
ALTER TABLE users
ADD COLUMN IF NOT EXISTS user_last_admin_action TIMESTAMP DEFAULT NULL,
ADD COLUMN IF NOT EXISTS user_admin_notes TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS user_last_login TIMESTAMP DEFAULT NULL,
ADD COLUMN IF NOT EXISTS user_failed_login_attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS user_is_locked BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS user_lock_until TIMESTAMP DEFAULT NULL;

-- Create admin_permissions table for fine-grained control
CREATE TABLE IF NOT EXISTS admin_permissions (
  permission_id SERIAL PRIMARY KEY,
  permission_admin_id INTEGER NOT NULL,
  permission_type VARCHAR(100) NOT NULL,
  permission_resource VARCHAR(100),
  permission_granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  permission_granted_by_admin_id INTEGER,
  
  FOREIGN KEY (permission_admin_id) REFERENCES users(user_id) ON DELETE CASCADE,
  FOREIGN KEY (permission_granted_by_admin_id) REFERENCES users(user_id) ON DELETE SET NULL,
  UNIQUE(permission_admin_id, permission_type, permission_resource)
);

-- Create index
CREATE INDEX idx_admin_permissions ON admin_permissions(permission_admin_id, permission_type);

-- Create admin_statistics_cache for performance (denormalized data)
CREATE TABLE IF NOT EXISTS admin_statistics_cache (
  stat_id SERIAL PRIMARY KEY,
  stat_key VARCHAR(100) NOT NULL UNIQUE,
  stat_value JSONB NOT NULL,
  stat_calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  stat_expires_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP + INTERVAL '1 hour'
);

-- Create index
CREATE INDEX idx_stat_key ON admin_statistics_cache(stat_key);
CREATE INDEX idx_stat_expires ON admin_statistics_cache(stat_expires_at);

-- Create device_access_logs table for security monitoring
CREATE TABLE IF NOT EXISTS device_access_logs (
  device_log_id SERIAL PRIMARY KEY,
  device_admin_id INTEGER NOT NULL,
  device_ip_address VARCHAR(50),
  device_user_agent VARCHAR(500),
  device_location VARCHAR(255),
  device_last_access TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  device_is_trusted BOOLEAN DEFAULT FALSE,
  
  FOREIGN KEY (device_admin_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Create index
CREATE INDEX idx_device_admin_id ON device_access_logs(device_admin_id);
CREATE INDEX idx_device_last_access ON device_access_logs(device_last_access);

-- Add new indexes to existing tables for admin queries
CREATE INDEX IF NOT EXISTS idx_fraud_score_date ON fraud_flags(fraud_score, fraud_detection_date);
CREATE INDEX IF NOT EXISTS idx_merchant_status_date ON merchant_profiles(merchant_verification_status, merchant_created_at);
CREATE INDEX IF NOT EXISTS idx_product_category_merchant ON products(product_category, product_merchant_id);
CREATE INDEX IF NOT EXISTS idx_user_role_status ON users(user_role, user_status);

COMMENT ON TABLE admin_permissions IS 'Fine-grained admin permissions for feature access control';
COMMENT ON TABLE admin_statistics_cache IS 'Cached statistics for admin dashboard performance';
COMMENT ON TABLE device_access_logs IS 'Track admin device access for security monitoring';