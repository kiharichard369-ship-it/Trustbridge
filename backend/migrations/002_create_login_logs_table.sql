-- Create login_logs table for tracking all login attempts
CREATE TABLE IF NOT EXISTS login_logs (
  login_id SERIAL PRIMARY KEY,
  login_user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  login_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  login_ip_address VARCHAR(50),
  login_status VARCHAR(50) NOT NULL CHECK (login_status IN ('success', 'failed')),
  login_failure_reason VARCHAR(255)
);

-- Index on user_id for querying login history by user
CREATE INDEX idx_login_logs_user_id ON login_logs(login_user_id);

-- Index on timestamp for efficient date-based queries
CREATE INDEX idx_login_logs_timestamp ON login_logs(login_timestamp);

-- Index on status for filtering successful/failed logins
CREATE INDEX idx_login_logs_status ON login_logs(login_status);

-- Composite index for common queries (user_id + timestamp)
CREATE INDEX idx_login_logs_user_timestamp ON login_logs(login_user_id, login_timestamp DESC);

COMMENT ON TABLE login_logs IS 'Audit log of all user login attempts for security monitoring';
COMMENT ON COLUMN login_logs.login_ip_address IS 'IP address of login attempt for security tracking';
COMMENT ON COLUMN login_logs.login_failure_reason IS 'Reason for failed login (e.g., invalid password, account suspended)';
