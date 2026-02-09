CREATE TABLE IF NOT EXISTS audit_logs (
  audit_id SERIAL PRIMARY KEY,
  audit_admin_id INTEGER NOT NULL,
  audit_action VARCHAR(255) NOT NULL,
  audit_resource_type VARCHAR(100),
  audit_resource_id INTEGER,
  audit_details TEXT,
  audit_old_values JSONB,
  audit_new_values JSONB,
  audit_ip_address VARCHAR(50),
  audit_user_agent VARCHAR(500),
  audit_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  audit_status VARCHAR(50) DEFAULT 'success',
  
  FOREIGN KEY (audit_admin_id) REFERENCES users(user_id) ON DELETE SET NULL
);

-- Create indexes for efficient querying
CREATE INDEX idx_audit_admin_id ON audit_logs(audit_admin_id);
CREATE INDEX idx_audit_timestamp ON audit_logs(audit_timestamp);
CREATE INDEX idx_audit_resource_type ON audit_logs(audit_resource_type, audit_resource_id);
CREATE INDEX idx_audit_action ON audit_logs(audit_action);
CREATE INDEX idx_audit_status ON audit_logs(audit_status);

-- Add comment
COMMENT ON TABLE audit_logs IS 'Stores all admin actions for audit trail and compliance';
COMMENT ON COLUMN audit_logs.audit_details IS 'JSON object with action-specific details';
COMMENT ON COLUMN audit_logs.audit_old_values IS 'Previous values before update (for data changes)';
COMMENT ON COLUMN audit_logs.audit_new_values IS 'New values after update (for data changes)';