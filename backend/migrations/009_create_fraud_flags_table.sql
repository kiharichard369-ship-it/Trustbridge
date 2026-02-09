/**
 * Fraud Flags Table
 * Fraud detection results
 */

CREATE TABLE fraud_flags (
  fraud_id SERIAL PRIMARY KEY,
  fraud_merchant_id INTEGER NOT NULL REFERENCES merchant_profiles(merchant_id),
  fraud_detection_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fraud_score INTEGER NOT NULL CHECK (fraud_score >= 0 AND fraud_score <= 100),
  fraud_reason TEXT NOT NULL,
  fraud_action_taken VARCHAR(50) DEFAULT 'none',
  fraud_reviewed_by_admin_id INTEGER REFERENCES users(user_id),
  fraud_reviewed_date TIMESTAMP,
  fraud_admin_comments TEXT,
  FOREIGN KEY (fraud_merchant_id) REFERENCES merchant_profiles(merchant_id)
);

CREATE INDEX idx_fraud_merchant_id ON fraud_flags(fraud_merchant_id);
CREATE INDEX idx_fraud_score ON fraud_flags(fraud_score DESC);