const pool = require('../config/database');

class AnalyticsService {
  /**
   * Get system health metrics
   */
  async getSystemHealth() {
    try {
      const metrics = {};

      // User statistics
      const users = await pool.query(`
        SELECT 
          user_role,
          COUNT(*) as count
        FROM users
        GROUP BY user_role
      `);
      metrics.users_by_role = users.rows;

      // Active sessions (users with logins in last 24 hours)
      const activeSessions = await pool.query(`
        SELECT COUNT(DISTINCT login_user_id) as active_users
        FROM login_logs
        WHERE login_timestamp >= NOW() - INTERVAL '24 hours'
        AND login_status = 'success'
      `);
      metrics.active_users_24h = activeSessions.rows[0].active_users;

      // Failed login attempts
      const failedLogins = await pool.query(`
        SELECT COUNT(*) as failed_count
        FROM login_logs
        WHERE login_status = 'failed'
        AND login_timestamp >= NOW() - INTERVAL '24 hours'
      `);
      metrics.failed_logins_24h = failedLogins.rows[0].failed_count;

      // Database table sizes (row counts)
      const tableSizes = await pool.query(`
        SELECT 
          'users' as table_name,
          COUNT(*) as row_count
        FROM users
        UNION ALL
        SELECT 'merchants', COUNT(*) FROM merchant_profiles
        UNION ALL
        SELECT 'products', COUNT(*) FROM products
        UNION ALL
        SELECT 'shopping_carts', COUNT(*) FROM shopping_carts
      `);
      metrics.table_sizes = tableSizes.rows;

      return metrics;
    } catch (error) {
      console.error('Error getting system health:', error);
      throw error;
    }
  }

  /**
   * Get merchant trend data over time
   */
  async getMerchantTrends(days = 30) {
    try {
      const result = await pool.query(`
        SELECT 
          DATE_TRUNC('day', merchant_created_at)::DATE as date,
          COUNT(*) as new_merchants,
          SUM(CASE WHEN merchant_verification_status = 'verified' THEN 1 ELSE 0 END) as verified,
          SUM(CASE WHEN merchant_verification_status = 'pending' THEN 1 ELSE 0 END) as pending,
          SUM(CASE WHEN merchant_verification_status = 'rejected' THEN 1 ELSE 0 END) as rejected
        FROM merchant_profiles
        WHERE merchant_created_at >= NOW() - INTERVAL '1 day' * $1
        GROUP BY DATE_TRUNC('day', merchant_created_at)
        ORDER BY date ASC`,
        [days]
      );
      return result.rows;
    } catch (error) {
      console.error('Error getting merchant trends:', error);
      throw error;
    }
  }

  /**
   * Get fraud detection trend
   */
  async getFraudDetectionTrends(days = 30) {
    try {
      const result = await pool.query(`
        SELECT 
          DATE_TRUNC('day', fraud_detection_date)::DATE as date,
          COUNT(*) as flags_detected,
          AVG(fraud_score) as avg_score,
          SUM(CASE WHEN fraud_score >= 70 THEN 1 ELSE 0 END) as high_risk,
          SUM(CASE WHEN fraud_score BETWEEN 30 AND 69 THEN 1 ELSE 0 END) as medium_risk,
          SUM(CASE WHEN fraud_score < 30 THEN 1 ELSE 0 END) as low_risk
        FROM fraud_flags
        WHERE fraud_detection_date >= NOW() - INTERVAL '1 day' * $1
        GROUP BY DATE_TRUNC('day', fraud_detection_date)
        ORDER BY date ASC`,
        [days]
      );
      return result.rows;
    } catch (error) {
      console.error('Error getting fraud trends:', error);
      throw error;
    }
  }

  /**
   * Get price trend by category
   */
  async getPriceTrendsByCategory(days = 30) {
    try {
      const result = await pool.query(`
        SELECT 
          p.product_category,
          DATE_TRUNC('day', ph.price_recorded_at)::DATE as date,
          COUNT(*) as price_records,
          AVG(ph.price_amount) as avg_price,
          MIN(ph.price_amount) as min_price,
          MAX(ph.price_amount) as max_price
        FROM price_history ph
        JOIN products p ON ph.price_product_id = p.product_id
        WHERE ph.price_recorded_at >= NOW() - INTERVAL '1 day' * $1
        GROUP BY p.product_category, DATE_TRUNC('day', ph.price_recorded_at)
        ORDER BY p.product_category, date ASC`,
        [days]
      );
      return result.rows;
    } catch (error) {
      console.error('Error getting price trends:', error);
      throw error;
    }
  }

  /**
   * Get consumer shopping behavior
   */
  async getConsumerShoppingBehavior(days = 30) {
    try {
      const result = await pool.query(`
        SELECT 
          DATE_TRUNC('day', sc.cart_updated_at)::DATE as date,
          COUNT(DISTINCT sc.cart_user_id) as active_shoppers,
          COUNT(DISTINCT ci.item_product_id) as unique_products_browsed,
          SUM(ci.item_quantity) as total_items,
          AVG(sc.cart_total_price) as avg_cart_value,
          SUM(sc.cart_total_price) as total_cart_value
        FROM shopping_carts sc
        LEFT JOIN cart_items ci ON sc.cart_id = ci.item_cart_id
        WHERE sc.cart_updated_at >= NOW() - INTERVAL '1 day' * $1
        GROUP BY DATE_TRUNC('day', sc.cart_updated_at)
        ORDER BY date ASC`,
        [days]
      );
      return result.rows;
    } catch (error) {
      console.error('Error getting consumer behavior:', error);
      throw error;
    }
  }

  /**
   * Get top performing merchants
   */
  async getTopPerformingMerchants(limit = 10) {
    try {
      const result = await pool.query(`
        SELECT 
          m.merchant_id,
          u.user_email,
          m.merchant_business_name,
          m.merchant_credibility_score,
          COUNT(p.product_id) as product_count,
          SUM(p.product_stock_quantity) as total_stock,
          COUNT(ff.fraud_id) as fraud_flags,
          m.merchant_verification_date as verified_date
        FROM merchant_profiles m
        JOIN users u ON m.merchant_user_id = u.user_id
        LEFT JOIN products p ON m.merchant_id = p.product_merchant_id
        LEFT JOIN fraud_flags ff ON m.merchant_id = ff.fraud_merchant_id
        WHERE m.merchant_verification_status = 'verified'
        GROUP BY m.merchant_id, u.user_email, m.merchant_business_name, 
                 m.merchant_credibility_score, m.merchant_verification_date
        ORDER BY m.merchant_credibility_score DESC, product_count DESC
        LIMIT $1`,
        [limit]
      );
      return result.rows;
    } catch (error) {
      console.error('Error getting top merchants:', error);
      throw error;
    }
  }

  /**
   * Get category performance
   */
  async getCategoryPerformance() {
    try {
      const result = await pool.query(`
        SELECT 
          p.product_category,
          COUNT(DISTINCT p.product_id) as total_products,
          COUNT(DISTINCT p.product_merchant_id) as merchant_count,
          AVG(p.product_price) as avg_price,
          SUM(ci.item_quantity) as total_items_in_carts,
          COUNT(DISTINCT ci.item_cart_id) as carts_with_category,
          SUM(pa.alert_id) as price_alerts_count
        FROM products p
        LEFT JOIN cart_items ci ON p.product_id = ci.item_product_id
        LEFT JOIN price_alerts pa ON p.product_id = pa.alert_product_id
        WHERE p.product_status = 'active'
        GROUP BY p.product_category
        ORDER BY total_items_in_carts DESC`
      );
      return result.rows;
    } catch (error) {
      console.error('Error getting category performance:', error);
      throw error;
    }
  }

  /**
   * Get verification completion metrics
   */
  async getVerificationMetrics() {
    try {
      const result = await pool.query(`
        SELECT 
          verification_status,
          COUNT(*) as count,
          AVG(EXTRACT(EPOCH FROM (verification_reviewed_date - verification_submitted_date))/3600) as avg_hours_to_review
        FROM verification_requests
        GROUP BY verification_status`
      );
      return result.rows;
    } catch (error) {
      console.error('Error getting verification metrics:', error);
      throw error;
    }
  }

  /**
   * Get login activity patterns
   */
  async getLoginPatterns(days = 30) {
    try {
      const result = await pool.query(`
        SELECT 
          DATE_TRUNC('day', login_timestamp)::DATE as date,
          EXTRACT(HOUR FROM login_timestamp)::INT as hour,
          COUNT(*) as login_attempts,
          SUM(CASE WHEN login_status = 'success' THEN 1 ELSE 0 END) as successful,
          SUM(CASE WHEN login_status = 'failed' THEN 1 ELSE 0 END) as failed
        FROM login_logs
        WHERE login_timestamp >= NOW() - INTERVAL '1 day' * $1
        GROUP BY DATE_TRUNC('day', login_timestamp), EXTRACT(HOUR FROM login_timestamp)
        ORDER BY date DESC, hour ASC`,
        [days]
      );
      return result.rows;
    } catch (error) {
      console.error('Error getting login patterns:', error);
      throw error;
    }
  }

  /**
   * Get system growth metrics
   */
  async getGrowthMetrics() {
    try {
      const metrics = {};

      // User growth (week over week)
      const userGrowth = await pool.query(`
        SELECT 
          COUNT(DISTINCT DATE_TRUNC('week', user_created_at)::DATE) as weeks_active,
          COUNT(*) as total_users
        FROM users`
      );
      metrics.user_growth = userGrowth.rows[0];

      // Merchant growth
      const merchantGrowth = await pool.query(`
        SELECT 
          COUNT(*) as total_merchants,
          SUM(CASE WHEN merchant_verification_status = 'verified' THEN 1 ELSE 0 END) as verified,
          ROUND((SUM(CASE WHEN merchant_verification_status = 'verified' THEN 1 ELSE 0 END)::float / 
                  NULLIF(COUNT(*), 0) * 100)::numeric, 2) as verification_rate
        FROM merchant_profiles`
      );
      metrics.merchant_growth = merchantGrowth.rows[0];

      // Product growth
      const productGrowth = await pool.query(`
        SELECT 
          COUNT(*) as total_products,
          SUM(CASE WHEN product_status = 'active' THEN 1 ELSE 0 END) as active_products,
          COUNT(DISTINCT product_category) as categories
        FROM products`
      );
      metrics.product_growth = productGrowth.rows[0];

      return metrics;
    } catch (error) {
      console.error('Error getting growth metrics:', error);
      throw error;
    }
  }
}

module.exports = new AnalyticsService();