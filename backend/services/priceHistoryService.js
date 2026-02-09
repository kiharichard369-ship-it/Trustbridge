const pool = require('../config/database');

class PriceHistoryService {
  /**
   * Record price change in history
   */
  async recordPriceChange(productId, amount, platformSource = 'trustbridge', isPromotional = false, discountPercentage = null) {
    try {
      const query = `
        INSERT INTO price_history (price_product_id, price_amount, price_platform_source, price_is_promotional, price_discount_percentage)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING price_id
      `;
      
      const result = await pool.query(query, [productId, amount, platformSource, isPromotional, discountPercentage]);
      return result.rows[0];
    } catch (error) {
      console.error('Error recording price change:', error);
      throw error;
    }
  }

  /**
   * Get price statistics for a product
   */
  async getPriceStats(productId, days = 30) {
    const query = `
      SELECT 
        COUNT(*) as total_records,
        AVG(price_amount) as average_price,
        MIN(price_amount) as min_price,
        MAX(price_amount) as max_price,
        MAX(price_recorded_at) as last_recorded
      FROM price_history
      WHERE price_product_id = $1
      AND price_recorded_at >= NOW() - INTERVAL '${days} days'
    `;
    
    const result = await pool.query(query, [productId]);
    return result.rows[0];
  }
}

module.exports = new PriceHistoryService();