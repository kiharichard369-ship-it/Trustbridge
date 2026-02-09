/**
 * Merchant Profiles Table
 * Stores business information for merchants
 * One merchant profile per merchant user
 */

CREATE TABLE IF NOT EXISTS merchant_profiles (
  merchant_id SERIAL PRIMARY KEY,
  merchant_user_id INTEGER NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  merchant_business_name VARCHAR(255) NOT NULL,
  merchant_business_registration VARCHAR(255) NOT NULL UNIQUE,
  merchant_phone_number VARCHAR(20) NOT NULL,
  merchant_location VARCHAR(255),
  merchant_description TEXT,
  merchant_verification_status VARCHAR(50) DEFAULT 'pending' 
    CHECK (merchant_verification_status IN ('pending', 'verified', 'rejected', 'suspended')),
  merchant_verification_date TIMESTAMP,
  merchant_rejection_reason TEXT,
  merchant_created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  merchant_updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  merchant_credibility_score DECIMAL(3,2) DEFAULT 0.0 CHECK (merchant_credibility_score >= 0 AND merchant_credibility_score <= 5.0)
);

-- Indexes for efficient querying
CREATE INDEX idx_merchant_verification_status ON merchant_profiles(merchant_verification_status);
CREATE INDEX idx_merchant_user_id ON merchant_profiles(merchant_user_id);
CREATE INDEX idx_merchant_credibility_score ON merchant_profiles(merchant_credibility_score);

COMMENT ON TABLE merchant_profiles IS 'Business profiles for merchant users';
COMMENT ON COLUMN merchant_profiles.merchant_credibility_score IS 'Score 0-5.0 based on verification and customer feedback';

