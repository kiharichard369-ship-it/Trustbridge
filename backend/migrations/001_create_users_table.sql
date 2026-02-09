-- Create users table with user_ prefix for all columns
CREATE TABLE IF NOT EXISTS users (
  user_id SERIAL PRIMARY KEY,
  user_email VARCHAR(255) NOT NULL UNIQUE,
  user_password VARCHAR(255) NOT NULL,
  user_name VARCHAR(255) NOT NULL,
  user_role VARCHAR(50) NOT NULL CHECK (user_role IN ('consumer', 'merchant', 'admin')),
  user_created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  user_updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  user_status VARCHAR(50) DEFAULT 'active' CHECK (user_status IN ('active', 'inactive', 'suspended'))
);

-- Create index on user_email for faster lookups during login
CREATE INDEX idx_users_email ON users(user_email);

-- Create index on user_role for role-based queries
CREATE INDEX idx_users_role ON users(user_role);

-- Create index on user_status for filtering active users
CREATE INDEX idx_users_status ON users(user_status);

-- Optional: Add comments to columns for documentation
COMMENT ON TABLE users IS 'Stores all user accounts (consumers, merchants, and admins)';
COMMENT ON COLUMN users.user_email IS 'Unique email address for login';
COMMENT ON COLUMN users.user_password IS 'Bcrypt hashed password (never plain text)';
COMMENT ON COLUMN users.user_role IS 'User type: consumer, merchant, or admin';
COMMENT ON COLUMN users.user_status IS 'Account status: active, inactive, or suspended';
