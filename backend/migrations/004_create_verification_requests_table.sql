/**
 * Verification Requests Table
 * Tracks merchant verification workflow
 * Manages documents and admin reviews
 */

CREATE TABLE IF NOT EXISTS verification_requests (
  verification_id SERIAL PRIMARY KEY,
  verification_merchant_id INTEGER NOT NULL REFERENCES merchant_profiles(merchant_id) ON DELETE CASCADE,
  verification_status VARCHAR(50) DEFAULT 'pending' 
    CHECK (verification_status IN ('pending', 'approved', 'rejected')),
  verification_documents_submitted TEXT,
  verification_submitted_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  verification_reviewed_date TIMESTAMP,
  verification_reviewed_by_admin_id INTEGER REFERENCES users(user_id),
  verification_comments TEXT
);

-- Indexes for efficient querying
CREATE INDEX idx_verification_status ON verification_requests(verification_status);
CREATE INDEX idx_verification_merchant_id ON verification_requests(verification_merchant_id);
CREATE INDEX idx_verification_reviewed_by_admin_id ON verification_requests(verification_reviewed_by_admin_id);

COMMENT ON TABLE verification_requests IS 'Merchant verification request queue for admin review';

