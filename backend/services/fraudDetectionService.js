const pool = require('../config/database');

/**
 * Calculate fraud score for a merchant
 * Returns score 0-100 (0 = safe, 100 = high risk)
 */
async function calculateFraudScore(merchantId) {
  try {
    const merchant = await pool.query(
      'SELECT * FROM merchant_profiles WHERE merchant_id = $1',
      [merchantId]
    );

    if (merchant.rows.length === 0) {
      return null;
    }

    const merchantData = merchant.rows[0];
    let fraudScore = 0;
    const reasons = [];

    // Rule 1: New merchant (created < 7 days ago) - 25 points
    const createdDate = new Date(merchantData.merchant_created_at);
    const daysSinceCreated = (Date.now() - createdDate.getTime()) / (1000 * 60 * 60 * 24);
    
    if (daysSinceCreated < 7) {
      fraudScore += 25;
      reasons.push(`New merchant (${daysSinceCreated.toFixed(1)} days old)`);
    }

    // Rule 2: Unverified merchant - 20 points
    if (merchantData.merchant_verification_status !== 'verified') {
      fraudScore += 20;
      reasons.push(`Unverified merchant (status: ${merchantData.merchant_verification_status})`);
    }

    // Rule 3: Low credibility score - 20 points
    if (merchantData.merchant_credibility_score < 2.0) {
      fraudScore += 20;
      reasons.push(`Low credibility score (${merchantData.merchant_credibility_score})`);
    }

    // Rule 4: Check product prices (suspiciously low)
    const products = await pool.query(
      `SELECT product_price FROM products WHERE product_merchant_id = $1`,
      [merchantId]
    );

    if (products.rows.length > 0) {
      // Get average price for products in same category
      const avgPriceResult = await pool.query(`
        SELECT AVG(product_price) as avg_price, product_category 
        FROM products 
        WHERE product_merchant_id != $1
        GROUP BY product_category
      `, [merchantId]);

      let suspiciousPriceCount = 0;
      
      for (const product of products.rows) {
        const productDetail = await pool.query(
          'SELECT product_category FROM products WHERE product_price = $1',
          [product.product_price]
        );

        for (const avg of avgPriceResult.rows) {
          if (product.product_price < avg.avg_price * 0.2) {
            suspiciousPriceCount++;
          }
        }
      }

      if (suspiciousPriceCount > 0) {
        fraudScore += 15;
        reasons.push(`${suspiciousPriceCount} products with suspiciously low prices`);
      }
    }

    // Rule 5: Check recent complaints/failures
    // Future implementation: track failed transactions
    
    // Cap score at 100
    fraudScore = Math.min(100, fraudScore);

    return {
      fraud_score: fraudScore,
      fraud_reason: JSON.stringify(reasons),
      risk_level: fraudScore < 30 ? 'low' : fraudScore < 60 ? 'medium' : 'high'
    };

  } catch (error) {
    console.error('Fraud detection error:', error.message);
    return null;
  }
}

/**
 * Check if transaction is suspicious
 */
async function flagSuspiciousTransaction(productId, quantity) {
  try {
    const product = await pool.query(
      'SELECT product_price FROM products WHERE product_id = $1',
      [productId]
    );

    if (product.rows.length === 0) return false;

    // Flag if: quantity > 20 AND price < 1000 KES
    const isSuspicious = quantity > 20 && product.rows[0].product_price < 1000;

    return isSuspicious;

  } catch (error) {
    console.error('Transaction check error:', error.message);
    return false;
  }
}

/**
 * Log fraud flag to database
 */
async function logFraudFlag(merchantId, fraudScore, reason, actionTaken = 'none', adminId = null) {
  try {
    const result = await pool.query(
      `INSERT INTO fraud_flags 
       (fraud_merchant_id, fraud_score, fraud_reason, fraud_action_taken, fraud_reviewed_by_admin_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING fraud_id`,
      [merchantId, fraudScore, reason, actionTaken, adminId]
    );

    console.log(`✓ Fraud flag logged: fraud_id=${result.rows[0].fraud_id}`);
    return result.rows[0];

  } catch (error) {
    console.error('Log fraud flag error:', error.message);
    return null;
  }
}

module.exports = {
  calculateFraudScore,
  flagSuspiciousTransaction,
  logFraudFlag
};
