const pool = require('../config/database');

class ReportingService {
  /**
   * Get market statistics for admin dashboard
   */
  async getMarketStatistics() {
    try {
      // Check cache first
      const cacheResult = await pool.query(
        'SELECT stat_value FROM admin_statistics_cache WHERE stat_key = $1 AND stat_expires_at > NOW()',
        ['market_stats']
      );

      if (cacheResult.rows.length > 0) {
        return JSON.parse(cacheResult.rows[0].stat_value);
      }

      // Calculate fresh statistics
      const stats = {};

      // Product count by category
      const categoryStats = await pool.query(`
        SELECT 
          product_category, 
          COUNT(*) as count,
          AVG(product_price) as avg_price,
          MIN(product_price) as min_price,
          MAX(product_price) as max_price
        FROM products
        WHERE product_status = 'active'
        GROUP BY product_category
        ORDER BY count DESC
      `);
      stats.product_count_by_category = categoryStats.rows;

      // Merchant statistics
      const merchantStats = await pool.query(`
        SELECT 
          merchant_verification_status,
          COUNT(*) as count,
          AVG(merchant_credibility_score) as avg_score
        FROM merchant_profiles
        GROUP BY merchant_verification_status
      `);
      stats.merchants_by_status = merchantStats.rows;

      // Overall merchant stats
      const totalMerchants = await pool.query(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN merchant_verification_status = 'verified' THEN 1 ELSE 0 END) as verified,
          SUM(CASE WHEN merchant_verification_status = 'suspended' THEN 1 ELSE 0 END) as suspended,
          AVG(merchant_credibility_score) as avg_credibility
        FROM merchant_profiles
      `);
      stats.merchant_overview = totalMerchants.rows[0];

      // Consumer statistics
      const consumerStats = await pool.query(`
        SELECT COUNT(*) as total
        FROM users
        WHERE user_role = 'consumer'
      `);
      stats.consumer_count = consumerStats.rows[0].total;

      // Fraud statistics
      const fraudStats = await pool.query(`
        SELECT 
          COUNT(*) as total_flagged,
          SUM(CASE WHEN fraud_score >= 70 THEN 1 ELSE 0 END) as high_risk,
          SUM(CASE WHEN fraud_score BETWEEN 30 AND 69 THEN 1 ELSE 0 END) as medium_risk,
          SUM(CASE WHEN fraud_score < 30 THEN 1 ELSE 0 END) as low_risk,
          AVG(fraud_score) as avg_score,
          MAX(fraud_detection_date) as last_detection
        FROM fraud_flags
      `);
      stats.fraud_overview = fraudStats.rows[0];

      // Fraud detection rate
      const fraudRate = await pool.query(`
        SELECT 
          COUNT(DISTINCT ff.fraud_merchant_id) as flagged_merchants,
          COUNT(DISTINCT mp.merchant_id) as total_merchants,
          ROUND(
            (COUNT(DISTINCT ff.fraud_merchant_id)::float / 
             NULLIF(COUNT(DISTINCT mp.merchant_id), 0) * 100)::numeric, 
            2
          ) as fraud_rate_percentage
        FROM merchant_profiles mp
        LEFT JOIN fraud_flags ff ON mp.merchant_id = ff.fraud_merchant_id
      `);
      stats.fraud_detection_rate = fraudRate.rows[0];

      // Price statistics
      const priceStats = await pool.query(`
        SELECT 
          COUNT(*) as total_price_records,
          AVG(price_amount) as avg_price,
          MIN(price_amount) as min_price,
          MAX(price_amount) as max_price,
          COUNT(DISTINCT price_product_id) as unique_products_tracked
        FROM price_history
      `);
      stats.price_overview = priceStats.rows[0];

      // Cache the results
      await pool.query(
        `INSERT INTO admin_statistics_cache (stat_key, stat_value)
         VALUES ($1, $2)
         ON CONFLICT (stat_key) DO UPDATE SET stat_value = $2, stat_calculated_at = NOW()`,
        ['market_stats', JSON.stringify(stats)]
      );

      return stats;
    } catch (error) {
      console.error('Error getting market statistics:', error);
      throw new Error('Failed to generate market statistics');
    }
  }

  /**
   * Get product statistics by category
   */
  async getProductStatistics() {
    try {
      const result = await pool.query(`
        SELECT 
          product_category,
          COUNT(*) as product_count,
          SUM(product_stock_quantity) as total_stock,
          AVG(product_price) as avg_price,
          MIN(product_price) as min_price,
          MAX(product_price) as max_price,
          COUNT(DISTINCT product_merchant_id) as merchant_count
        FROM products
        WHERE product_status = 'active'
        GROUP BY product_category
        ORDER BY product_count DESC
      `);
      return result.rows;
    } catch (error) {
      console.error('Error getting product statistics:', error);
      throw error;
    }
  }

  /**
   * Get merchant distribution statistics
   */
  async getMerchantDistribution() {
    try {
      const result = await pool.query(`
        SELECT 
          merchant_verification_status as status,
          COUNT(*) as merchant_count,
          AVG(merchant_credibility_score) as avg_score,
          COUNT(DISTINCT mp.merchant_user_id) as unique_users,
          (SELECT COUNT(*) FROM products WHERE product_merchant_id IN (
            SELECT merchant_id FROM merchant_profiles WHERE merchant_verification_status = $1
          )) as total_products
        FROM merchant_profiles mp
        GROUP BY merchant_verification_status
      `, ['verified']);
      return result.rows;
    } catch (error) {
      console.error('Error getting merchant distribution:', error);
      throw error;
    }
  }

  /**
   * Get consumer behavior insights
   */
  async getConsumerBehaviorInsights() {
    try {
      const insights = {};

      // Total consumers
      const consumers = await pool.query(`
        SELECT COUNT(*) as total FROM users WHERE user_role = 'consumer'
      `);
      insights.total_consumers = consumers.rows[0].total;

      // Active consumers (those with items in cart or recent shopping)
      const activeConsumers = await pool.query(`
        SELECT COUNT(DISTINCT cart_user_id) as active_consumers
        FROM shopping_carts
        WHERE cart_updated_at >= NOW() - INTERVAL '7 days'
      `);
      insights.active_consumers = activeConsumers.rows[0].active_consumers;

      // Average cart value
      const avgCart = await pool.query(`
        SELECT AVG(cart_total_price) as avg_cart_value
        FROM shopping_carts
        WHERE cart_total_price > 0
      `);
      insights.avg_cart_value = avgCart.rows[0].avg_cart_value;

      // Most browsed categories
      const categories = await pool.query(`
        SELECT 
          product_category,
          COUNT(*) as browse_count
        FROM cart_items ci
        JOIN products p ON ci.item_product_id = p.product_id
        GROUP BY product_category
        ORDER BY browse_count DESC
        LIMIT 5
      `);
      insights.top_browsed_categories = categories.rows;

      return insights;
    } catch (error) {
      console.error('Error getting consumer insights:', error);
      throw error;
    }
  }

  /**
   * Get sales performance metrics
   */
  async getSalesMetrics() {
    try {
      const metrics = {};

      // Total items in carts (indicator of demand)
      const cartMetrics = await pool.query(`
        SELECT 
          COUNT(DISTINCT cart_id) as active_carts,
          SUM(cart_item_count) as total_items_in_carts,
          SUM(cart_total_price) as total_cart_value,
          AVG(cart_total_price) as avg_order_value
        FROM shopping_carts
        WHERE cart_item_count > 0
      `);
      metrics.cart_metrics = cartMetrics.rows[0];

      // Price alerts (customer interest indicator)
      const alerts = await pool.query(`
        SELECT COUNT(*) as active_price_alerts
        FROM price_alerts
        WHERE alert_is_active = TRUE
      `);
      metrics.active_price_alerts = alerts.rows[0].active_price_alerts;

      // Top merchants by products
      const topMerchants = await pool.query(`
        SELECT 
          m.merchant_id,
          u.user_email,
          m.merchant_business_name,
          COUNT(p.product_id) as product_count,
          m.merchant_credibility_score,
          SUM(p.product_stock_quantity) as total_stock
        FROM merchant_profiles m
        JOIN users u ON m.merchant_user_id = u.user_id
        LEFT JOIN products p ON m.merchant_id = p.product_merchant_id
        WHERE m.merchant_verification_status = 'verified'
        GROUP BY m.merchant_id, u.user_email, m.merchant_business_name, m.merchant_credibility_score
        ORDER BY product_count DESC
        LIMIT 10
      `);
      metrics.top_merchants = topMerchants.rows;

      return metrics;
    } catch (error) {
      console.error('Error getting sales metrics:', error);
      throw error;
    }
  }

  /**
   * Clear statistics cache
   */
  async clearStatisticsCache() {
    try {
      await pool.query('DELETE FROM admin_statistics_cache WHERE stat_expires_at <= NOW()');
      return true;
    } catch (error) {
      console.error('Error clearing statistics cache:', error);
      throw error;
    }
  }
}

module.exports = new ReportingService();