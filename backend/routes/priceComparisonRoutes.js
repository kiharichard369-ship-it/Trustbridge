const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { verifyJWTMiddleware, authorizeMiddleware } = require('../middleware/authMiddleware');
const priceHistoryService = require('../services/priceHistoryService');

/**
 * @swagger
 * /prices/compare:
 *   get:
 *     tags:
 *       - Price Comparison
 *     summary: Compare prices across platforms for a product
 *     description: |
 *       Search for products and compare prices across all verified merchants.
 *       Returns the lowest price, highest price, and all price variants.
 *     operationId: comparePrices
 *     parameters:
 *       - name: product_name
 *         in: query
 *         required: true
 *         description: Product name to search (searches product_name and product_description)
 *         schema:
 *           type: string
 *           example: iPhone 15
 *       - name: category
 *         in: query
 *         description: Filter results by product category
 *         schema:
 *           type: string
 *           enum: [electronics, fashion, home_garden, books_media, health_beauty, automotive]
 *           example: electronics
 *       - name: page
 *         in: query
 *         description: Page number for pagination
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *       - name: limit
 *         in: query
 *         description: Number of results per page
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 100
 *     responses:
 *       200:
 *         description: Price comparison results successfully retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       product_id:
 *                         type: integer
 *                         example: 1
 *                       product_name:
 *                         type: string
 *                         example: iPhone 15 Pro
 *                       product_price:
 *                         type: number
 *                         format: decimal
 *                         example: 99999.00
 *                         description: Price from first/primary merchant
 *                       product_image_url:
 *                         type: string
 *                         example: /uploads/products/1/image.jpg
 *                       merchant_business_name:
 *                         type: string
 *                         example: TechHub Kenya
 *                       merchant_credibility_score:
 *                         type: number
 *                         format: decimal
 *                         minimum: 0
 *                         maximum: 5
 *                         example: 4.5
 *                       product_category:
 *                         type: string
 *                         example: electronics
 *                       lowest_price:
 *                         type: number
 *                         format: decimal
 *                         example: 85000.00
 *                         description: Lowest price across all merchants
 *                       highest_price:
 *                         type: number
 *                         format: decimal
 *                         example: 105000.00
 *                       price_variants:
 *                         type: array
 *                         description: All price variants from different merchants
 *                         items:
 *                           type: object
 *                           properties:
 *                             platform_source:
 *                               type: string
 *                               example: trustbridge
 *                             price:
 *                               type: number
 *                               format: decimal
 *                             merchant_name:
 *                               type: string
 *                             merchant_credibility_score:
 *                               type: number
 *                       price_saved_potential:
 *                         type: number
 *                         format: decimal
 *                         example: 20000.00
 *                         description: Potential savings (highest_price - lowest_price)
 *                       last_price_update:
 *                         type: string
 *                         format: date-time
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                       example: 45
 *                     pages:
 *                       type: integer
 *                       example: 5
 *                     current_page:
 *                       type: integer
 *                       example: 1
 *                     per_page:
 *                       type: integer
 *                       example: 10
 *       400:
 *         description: Invalid request parameters
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: product_name is required
 *                 code:
 *                   type: string
 *                   example: INVALID_PRODUCT_NAME
 *                 status:
 *                   type: integer
 *                   example: 400
 *       500:
 *         description: Server error during price comparison
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 code:
 *                   type: string
 *                   example: PRICE_COMPARISON_ERROR
 */
router.get('/compare', async (req, res) => {
  try {
    const { product_name, category, page = 1, limit = 10 } = req.query;
    
    if (!product_name || product_name.trim().length === 0) {
      return res.status(400).json({
        error: true,
        message: 'product_name is required',
        code: 'INVALID_PRODUCT_NAME',
        status: 400
      });
    }
    
    const offset = (page - 1) * limit;
    const searchTerm = `%${product_name}%`;
    
    // Build base query
    let baseQuery = `
      SELECT 
        p.product_id,
        p.product_name,
        p.product_price,
        p.product_image_url,
        p.product_category,
        m.merchant_id,
        m.merchant_business_name,
        m.merchant_credibility_score,
        'trustbridge' as platform_source
      FROM products p
      JOIN merchant_profiles m ON p.product_merchant_id = m.merchant_id
      WHERE (p.product_name ILIKE $1 OR p.product_description ILIKE $1)
      AND p.product_status = 'active'
      AND m.merchant_verification_status = 'verified'
    `;
    
    let countQuery = `
      SELECT COUNT(*) as total
      FROM products p
      JOIN merchant_profiles m ON p.product_merchant_id = m.merchant_id
      WHERE (p.product_name ILIKE $1 OR p.product_description ILIKE $1)
      AND p.product_status = 'active'
      AND m.merchant_verification_status = 'verified'
    `;
    
    const params = [searchTerm];
    
    if (category) {
      baseQuery += ` AND p.product_category = $2`;
      countQuery += ` AND p.product_category = $2`;
      params.push(category);
    }
    
    baseQuery += ` ORDER BY p.product_price ASC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    
    // Execute queries
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0]?.total) || 0;
    
    const productsResult = await pool.query(baseQuery, [...params, limit, offset]);
    
    // Group by product and calculate comparisons
    const groupedProducts = {};
    
    for (const row of productsResult.rows) {
      const key = row.product_id;
      
      if (!groupedProducts[key]) {
        groupedProducts[key] = {
          product_id: row.product_id,
          product_name: row.product_name,
          product_category: row.product_category,
          product_image_url: row.product_image_url,
          price_variants: [],
          merchants: []
        };
      }
      
      groupedProducts[key].price_variants.push({
        platform_source: row.platform_source,
        price: parseFloat(row.product_price),
        merchant_name: row.merchant_business_name,
        merchant_credibility_score: row.merchant_credibility_score
      });
      
      groupedProducts[key].merchants.push({
        merchant_id: row.merchant_id,
        merchant_business_name: row.merchant_business_name,
        merchant_credibility_score: row.merchant_credibility_score
      });
    }
    
    // Format response
    const results = Object.values(groupedProducts).map(product => {
      const prices = product.price_variants.map(v => v.price);
      const lowestPrice = Math.min(...prices);
      const highestPrice = Math.max(...prices);
      
      return {
        product_id: product.product_id,
        product_name: product.product_name,
        product_price: product.price_variants[0]?.price || 0,
        product_image_url: product.product_image_url,
        merchant_business_name: product.merchants[0]?.merchant_business_name,
        merchant_credibility_score: product.merchants[0]?.merchant_credibility_score,
        product_category: product.product_category,
        lowest_price: lowestPrice,
        highest_price: highestPrice,
        price_variants: product.price_variants,
        price_saved_potential: highestPrice - lowestPrice,
        last_price_update: new Date().toISOString()
      };
    });
    
    res.json({
      success: true,
      data: results,
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        current_page: parseInt(page),
        per_page: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Price comparison error:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to compare prices',
      code: 'PRICE_COMPARISON_ERROR',
      status: 500
    });
  }
});

/**
 * @swagger
 * /prices/{product_id}/history:
 *   get:
 *     tags:
 *       - Price Comparison
 *     summary: Get price history and trends for a product
 *     description: |
 *       Retrieve historical price data for a product with trend analysis.
 *       Calculates average, minimum, maximum prices and trend direction.
 *     operationId: getPriceHistory
 *     parameters:
 *       - name: product_id
 *         in: path
 *         required: true
 *         description: Product ID
 *         schema:
 *           type: integer
 *           example: 1
 *       - name: days
 *         in: query
 *         description: Number of days of history to retrieve (default 30)
 *         schema:
 *           type: integer
 *           default: 30
 *           minimum: 1
 *           maximum: 365
 *     responses:
 *       200:
 *         description: Price history and statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 product_id:
 *                   type: integer
 *                   example: 1
 *                 product_name:
 *                   type: string
 *                   example: iPhone 15 Pro
 *                 period_days:
 *                   type: integer
 *                   example: 30
 *                 history:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       price_amount:
 *                         type: number
 *                         format: decimal
 *                         example: 99999.00
 *                       price_recorded_at:
 *                         type: string
 *                         format: date
 *                         example: "2024-12-15"
 *                       price_platform_source:
 *                         type: string
 *                         example: trustbridge
 *                       price_is_promotional:
 *                         type: boolean
 *                         example: false
 *                       price_discount_percentage:
 *                         type: number
 *                         format: decimal
 *                         nullable: true
 *                         example: null
 *                 statistics:
 *                   type: object
 *                   properties:
 *                     average_price:
 *                       type: number
 *                       format: decimal
 *                       example: 95000.50
 *                     min_price:
 *                       type: number
 *                       format: decimal
 *                       example: 85000.00
 *                     max_price:
 *                       type: number
 *                       format: decimal
 *                       example: 105000.00
 *                     price_trend:
 *                       type: string
 *                       enum: [ascending, descending, stable]
 *                       example: descending
 *                       description: Trend direction based on current vs average price
 *                     trend_percentage:
 *                       type: number
 *                       format: decimal
 *                       example: 10.5
 *                       description: Percentage change in trend
 *       404:
 *         description: Product not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Product not found
 *                 code:
 *                   type: string
 *                   example: PRODUCT_NOT_FOUND
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 code:
 *                   type: string
 *                   example: HISTORY_FETCH_ERROR
 */
router.get('/:product_id/history', async (req, res) => {
  try {
    const { product_id } = req.params;
    const { days = 30 } = req.query;
    
    // Validate product exists
    const productQuery = 'SELECT product_name FROM products WHERE product_id = $1';
    const productResult = await pool.query(productQuery, [product_id]);
    
    if (productResult.rows.length === 0) {
      return res.status(404).json({
        error: true,
        message: 'Product not found',
        code: 'PRODUCT_NOT_FOUND',
        status: 404
      });
    }
    
    const productName = productResult.rows[0].product_name;
    
    // Get price history
    const historyQuery = `
      SELECT 
        price_id,
        price_amount,
        price_recorded_at,
        price_platform_source,
        price_is_promotional,
        price_discount_percentage
      FROM price_history
      WHERE price_product_id = $1
      AND price_recorded_at >= NOW() - INTERVAL '${days} days'
      ORDER BY price_recorded_at ASC
    `;
    
    const historyResult = await pool.query(historyQuery, [product_id]);
    const history = historyResult.rows;
    
    // Calculate statistics
    const prices = history.map(h => parseFloat(h.price_amount));
    
    if (prices.length === 0) {
      // No history, get current price
      const currentQuery = 'SELECT product_price FROM products WHERE product_id = $1';
      const currentResult = await pool.query(currentQuery, [product_id]);
      const currentPrice = parseFloat(currentResult.rows[0]?.product_price) || 0;
      
      return res.json({
        success: true,
        product_id: parseInt(product_id),
        product_name: productName,
        period_days: parseInt(days),
        history: [{
          price_amount: currentPrice,
          price_recorded_at: new Date().toISOString().split('T')[0],
          price_platform_source: 'trustbridge',
          price_is_promotional: false
        }],
        statistics: {
          average_price: currentPrice,
          min_price: currentPrice,
          max_price: currentPrice,
          price_trend: 'stable',
          trend_percentage: 0
        }
      });
    }
    
    const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const currentPrice = prices[prices.length - 1];
    
    let trend = 'stable';
    let trendPercentage = 0;
    
    if (currentPrice > avgPrice * 1.02) {
      trend = 'ascending';
      trendPercentage = ((currentPrice - minPrice) / minPrice) * 100;
    } else if (currentPrice < avgPrice * 0.98) {
      trend = 'descending';
      trendPercentage = ((maxPrice - currentPrice) / maxPrice) * 100;
    }
    
    res.json({
      success: true,
      product_id: parseInt(product_id),
      product_name: productName,
      period_days: parseInt(days),
      history: history.map(h => ({
        price_amount: parseFloat(h.price_amount),
        price_recorded_at: new Date(h.price_recorded_at).toISOString().split('T')[0],
        price_platform_source: h.price_platform_source,
        price_is_promotional: h.price_is_promotional,
        price_discount_percentage: h.price_discount_percentage
      })),
      statistics: {
        average_price: Math.round(avgPrice * 100) / 100,
        min_price: minPrice,
        max_price: maxPrice,
        price_trend: trend,
        trend_percentage: Math.round(trendPercentage * 100) / 100
      }
    });
  } catch (error) {
    console.error('Price history error:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to fetch price history',
      code: 'HISTORY_FETCH_ERROR',
      status: 500
    });
  }
});

/**
 * @swagger
 * /prices:
 *   post:
 *     tags:
 *       - Price Alerts
 *     summary: Create a price alert for a product
 *     description: |
 *       Set up a price alert when a product drops to your target price.
 *       Maximum 50 active alerts per consumer user.
 *     operationId: createPriceAlert
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - product_id
 *               - target_price
 *             properties:
 *               product_id:
 *                 type: integer
 *                 example: 1
 *                 description: Product ID to set alert for
 *               target_price:
 *                 type: number
 *                 format: decimal
 *                 example: 80000.00
 *                 description: Price threshold (must be less than current price)
 *     responses:
 *       201:
 *         description: Price alert created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Price alert created successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     alert_id:
 *                       type: integer
 *                       example: 1
 *                     alert_product_id:
 *                       type: integer
 *                       example: 1
 *                     alert_target_price:
 *                       type: number
 *                       format: decimal
 *                       example: 80000.00
 *                     alert_created_at:
 *                       type: string
 *                       format: date-time
 *                     current_price:
 *                       type: number
 *                       format: decimal
 *                       example: 99999.00
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                 code:
 *                   type: string
 *                   example: INVALID_TARGET_PRICE
 *                 details:
 *                   type: object
 *                   properties:
 *                     currentPrice:
 *                       type: number
 *                     targetPrice:
 *                       type: number
 *       401:
 *         description: Unauthorized - consumer role required
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *       404:
 *         description: Product not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Product not found
 *                 code:
 *                   type: string
 *                   example: PRODUCT_NOT_FOUND
 */
router.post('/', verifyJWTMiddleware, authorizeMiddleware(['consumer']), async (req, res) => {
  try {
    const { product_id, target_price } = req.body;
    const userId = req.user.user_id;
    
    // Validation
    if (!product_id || !target_price) {
      return res.status(400).json({
        error: true,
        message: 'product_id and target_price are required',
        code: 'MISSING_FIELDS',
        status: 400
      });
    }
    
    if (isNaN(target_price) || target_price <= 0) {
      return res.status(400).json({
        error: true,
        message: 'target_price must be a positive number',
        code: 'INVALID_PRICE',
        status: 400
      });
    }
    
    // Verify product exists and get current price
    const productQuery = 'SELECT product_id, product_price FROM products WHERE product_id = $1';
    const productResult = await pool.query(productQuery, [product_id]);
    
    if (productResult.rows.length === 0) {
      return res.status(404).json({
        error: true,
        message: 'Product not found',
        code: 'PRODUCT_NOT_FOUND',
        status: 404
      });
    }
    
    const currentPrice = parseFloat(productResult.rows[0].product_price);
    
    if (target_price >= currentPrice) {
      return res.status(400).json({
        error: true,
        message: 'target_price must be less than current product price',
        code: 'INVALID_TARGET_PRICE',
        status: 400,
        details: { currentPrice, targetPrice: target_price }
      });
    }
    
    // Check max alerts per user
    const countQuery = 'SELECT COUNT(*) as count FROM price_alerts WHERE alert_user_id = $1 AND alert_is_active = true';
    const countResult = await pool.query(countQuery, [userId]);
    
    if (parseInt(countResult.rows[0].count) >= 50) {
      return res.status(400).json({
        error: true,
        message: 'Maximum 50 active alerts per user',
        code: 'MAX_ALERTS_EXCEEDED',
        status: 400
      });
    }
    
    // Create alert
    const insertQuery = `
      INSERT INTO price_alerts (alert_user_id, alert_product_id, alert_target_price)
      VALUES ($1, $2, $3)
      RETURNING alert_id, alert_user_id, alert_product_id, alert_target_price, alert_created_at
    `;
    
    const insertResult = await pool.query(insertQuery, [userId, product_id, target_price]);
    const alert = insertResult.rows[0];
    
    res.status(201).json({
      success: true,
      message: 'Price alert created successfully',
      data: {
        alert_id: alert.alert_id,
        alert_product_id: alert.alert_product_id,
        alert_target_price: parseFloat(alert.alert_target_price),
        alert_created_at: alert.alert_created_at,
        current_price: currentPrice
      }
    });
  } catch (error) {
    console.error('Price alert creation error:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to create price alert',
      code: 'ALERT_CREATION_ERROR',
      status: 500
    });
  }
});

module.exports = router;