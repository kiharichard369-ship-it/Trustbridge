/**
 * Products Table
 * Product listings by merchants
 */

CREATE TABLE IF NOT EXISTS products (
  product_id SERIAL PRIMARY KEY,
  product_merchant_id INTEGER NOT NULL REFERENCES merchant_profiles(merchant_id) ON DELETE CASCADE,
  product_name VARCHAR(255) NOT NULL,
  product_description TEXT,
  product_category VARCHAR(100) NOT NULL 
    CHECK (product_category IN ('electronics', 'fashion', 'home_garden', 'books_media', 'health_beauty', 'automotive')),
  product_price DECIMAL(10,2) NOT NULL CHECK (product_price > 0),
  product_image_url VARCHAR(500),
  product_stock_quantity INTEGER DEFAULT 0 CHECK (product_stock_quantity >= 0),
  product_status VARCHAR(50) DEFAULT 'active' 
    CHECK (product_status IN ('active', 'inactive', 'discontinued')),
  product_created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  product_updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for efficient querying
CREATE INDEX idx_product_merchant_id ON products(product_merchant_id);
CREATE INDEX idx_product_category ON products(product_category);
CREATE INDEX idx_product_status ON products(product_status);
CREATE INDEX idx_product_name ON products(product_name);

COMMENT ON TABLE products IS 'Product listings from merchants';
