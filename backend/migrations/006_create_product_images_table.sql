/**
 * Product Images Table
 * Multiple images per product
 */

CREATE TABLE IF NOT EXISTS product_images (
  image_id SERIAL PRIMARY KEY,
  image_product_id INTEGER NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
  image_url VARCHAR(500) NOT NULL,
  image_alt_text VARCHAR(255),
  image_uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  image_is_primary BOOLEAN DEFAULT false
);

-- Index for efficient product image lookup
CREATE INDEX idx_product_images_product_id ON product_images(image_product_id);
CREATE INDEX idx_product_images_is_primary ON product_images(image_is_primary);

COMMENT ON TABLE product_images IS 'Images for product listings';
