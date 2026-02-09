// ============ SHOPPING CART ROUTES - COMPLETE ============
// routes/cartRoutes.js

const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { verifyJWTMiddleware, authorizeMiddleware } = require('../middleware/authMiddleware');

/**
 * Helper: Get or create shopping cart for user
 */
async function getOrCreateCart(userId) {
  const selectQuery = 'SELECT cart_id FROM shopping_carts WHERE cart_user_id = $1';
  const selectResult = await pool.query(selectQuery, [userId]);
  
  if (selectResult.rows.length > 0) {
    return selectResult.rows[0].cart_id;
  }
  
  const insertQuery = `
    INSERT INTO shopping_carts (cart_user_id)
    VALUES ($1)
    RETURNING cart_id
  `;
  const insertResult = await pool.query(insertQuery, [userId]);
  return insertResult.rows[0].cart_id;
}

/**
 * Helper: Get formatted cart response
 */
async function getFormattedCart(cartId) {
  const cartQuery = `
    SELECT cart_id, cart_user_id, cart_total_price, cart_item_count, cart_created_at, cart_updated_at
    FROM shopping_carts
    WHERE cart_id = $1
  `;
  
  const cartResult = await pool.query(cartQuery, [cartId]);
  
  if (cartResult.rows.length === 0) {
    return null;
  }
  
  const cart = cartResult.rows[0];
  
  const itemsQuery = `
    SELECT 
      ci.item_id,
      ci.item_product_id,
      ci.item_quantity,
      ci.item_unit_price,
      p.product_name,
      p.product_image_url,
      p.product_category,
      m.merchant_business_name,
      m.merchant_credibility_score
    FROM cart_items ci
    JOIN products p ON ci.item_product_id = p.product_id
    JOIN merchant_profiles m ON p.product_merchant_id = m.merchant_id
    WHERE ci.item_cart_id = $1
    ORDER BY ci.item_added_at DESC
  `;
  
  const itemsResult = await pool.query(itemsQuery, [cartId]);
  
  return {
    cart_id: cart.cart_id,
    cart_item_count: parseInt(cart.cart_item_count),
    cart_total_price: parseFloat(cart.cart_total_price),
    cart_created_at: cart.cart_created_at,
    cart_updated_at: cart.cart_updated_at,
    cart_items: itemsResult.rows.map(item => ({
      item_id: item.item_id,
      product_id: item.item_product_id,
      product_name: item.product_name,
      product_image_url: item.product_image_url,
      product_category: item.product_category,
      item_quantity: parseInt(item.item_quantity),
      item_unit_price: parseFloat(item.item_unit_price),
      item_subtotal: parseFloat(item.item_quantity) * parseFloat(item.item_unit_price),
      merchant_business_name: item.merchant_business_name,
      merchant_credibility_score: item.merchant_credibility_score
    }))
  };
}

// ============ POST /cart/items - Add to Cart ============
/**
 * @swagger
 * /cart/items:
 *   post:
 *     tags:
 *       - Shopping Cart
 *     summary: Add item to shopping cart
 *     description: |
 *       Add a product to the user's shopping cart.
 *       If product already in cart, increases quantity.
 *       Validates stock availability and quantity limits.
 *       Uses database transactions to ensure data integrity.
 *     operationId: addToCart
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
 *               - item_quantity
 *             properties:
 *               product_id:
 *                 type: integer
 *                 example: 1
 *                 description: Product ID to add
 *               item_quantity:
 *                 type: integer
 *                 example: 2
 *                 minimum: 1
 *                 maximum: 100
 *                 description: Quantity to add (1-100)
 *     responses:
 *       201:
 *         description: Item successfully added to cart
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
 *                   example: Item added to cart
 *                 data:
 *                   type: object
 *                   properties:
 *                     cart_id:
 *                       type: integer
 *                       example: 5
 *                     cart_item_count:
 *                       type: integer
 *                       example: 3
 *                     cart_total_price:
 *                       type: number
 *                       format: decimal
 *                       example: 250000.00
 *                     cart_items:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           item_id:
 *                             type: integer
 *                           product_id:
 *                             type: integer
 *                           product_name:
 *                             type: string
 *                           product_image_url:
 *                             type: string
 *                           product_category:
 *                             type: string
 *                           item_quantity:
 *                             type: integer
 *                           item_unit_price:
 *                             type: number
 *                             format: decimal
 *                             description: Price snapshot at purchase time
 *                           item_subtotal:
 *                             type: number
 *                             format: decimal
 *                           merchant_business_name:
 *                             type: string
 *                           merchant_credibility_score:
 *                             type: number
 *                     cart_created_at:
 *                       type: string
 *                       format: date-time
 *                     cart_updated_at:
 *                       type: string
 *                       format: date-time
 *       400:
 *         description: Validation error (missing fields, invalid quantity, insufficient stock)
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
 *                   enum: [MISSING_FIELDS, INVALID_QUANTITY, INSUFFICIENT_STOCK, QUANTITY_EXCEEDED]
 *                 status:
 *                   type: integer
 *                 details:
 *                   type: object
 *                   properties:
 *                     requested:
 *                       type: integer
 *                     available:
 *                       type: integer
 *       401:
 *         description: Unauthorized - consumer role required
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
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
 *                   example: ADD_CART_ERROR
 */
router.post('/items', verifyJWTMiddleware, authorizeMiddleware(['consumer']), async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { product_id, item_quantity } = req.body;
    const userId = req.user.user_id;
    
    // Validation
    if (!product_id || !item_quantity) {
      return res.status(400).json({
        error: true,
        message: 'product_id and item_quantity are required',
        code: 'MISSING_FIELDS',
        status: 400
      });
    }
    
    const quantity = parseInt(item_quantity);
    if (isNaN(quantity) || quantity < 1 || quantity > 100) {
      return res.status(400).json({
        error: true,
        message: 'item_quantity must be between 1 and 100',
        code: 'INVALID_QUANTITY',
        status: 400
      });
    }
    
    // Start transaction
    await client.query('BEGIN');
    
    // Verify product exists and has stock
    const productQuery = 'SELECT product_id, product_price, product_stock_quantity FROM products WHERE product_id = $1';
    const productResult = await client.query(productQuery, [product_id]);
    
    if (productResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        error: true,
        message: 'Product not found',
        code: 'PRODUCT_NOT_FOUND',
        status: 404
      });
    }
    
    const product = productResult.rows[0];
    const productPrice = parseFloat(product.product_price);
    const availableStock = parseInt(product.product_stock_quantity);
    
    if (availableStock < quantity) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: true,
        message: 'Insufficient stock available',
        code: 'INSUFFICIENT_STOCK',
        status: 400,
        details: {
          requested: quantity,
          available: availableStock
        }
      });
    }
    
    // Get or create cart
    const cartQuery = 'SELECT cart_id FROM shopping_carts WHERE cart_user_id = $1 FOR UPDATE';
    let cartResult = await client.query(cartQuery, [userId]);
    
    let cartId;
    if (cartResult.rows.length > 0) {
      cartId = cartResult.rows[0].cart_id;
    } else {
      const insertCartQuery = `
        INSERT INTO shopping_carts (cart_user_id)
        VALUES ($1)
        RETURNING cart_id
      `;
      const insertResult = await client.query(insertCartQuery, [userId]);
      cartId = insertResult.rows[0].cart_id;
    }
    
    // Check if product already in cart
    const existingItemQuery = 'SELECT item_id, item_quantity FROM cart_items WHERE item_cart_id = $1 AND item_product_id = $2';
    const existingResult = await client.query(existingItemQuery, [cartId, product_id]);
    
    if (existingResult.rows.length > 0) {
      // Update existing item
      const itemId = existingResult.rows[0].item_id;
      const newQuantity = parseInt(existingResult.rows[0].item_quantity) + quantity;
      
      if (newQuantity > 100) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          error: true,
          message: 'Total quantity exceeds maximum of 100',
          code: 'QUANTITY_EXCEEDED',
          status: 400
        });
      }
      
      if (newQuantity > availableStock) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          error: true,
          message: 'Insufficient stock for requested quantity',
          code: 'INSUFFICIENT_STOCK',
          status: 400
        });
      }
      
      const updateItemQuery = `
        UPDATE cart_items
        SET item_quantity = $1
        WHERE item_id = $2
      `;
      await client.query(updateItemQuery, [newQuantity, itemId]);
    } else {
      // Create new cart item
      const insertItemQuery = `
        INSERT INTO cart_items (item_cart_id, item_product_id, item_quantity, item_unit_price)
        VALUES ($1, $2, $3, $4)
      `;
      await client.query(insertItemQuery, [cartId, product_id, quantity, productPrice]);
    }
    
    // Update cart totals
    const totalsQuery = `
      SELECT 
        COUNT(*) as item_count,
        COALESCE(SUM(item_quantity * item_unit_price), 0) as total_price
      FROM cart_items
      WHERE item_cart_id = $1
    `;
    
    const totalsResult = await client.query(totalsQuery, [cartId]);
    const itemCount = parseInt(totalsResult.rows[0].item_count) || 0;
    const totalPrice = parseFloat(totalsResult.rows[0].total_price) || 0;
    
    const updateCartQuery = `
      UPDATE shopping_carts
      SET cart_total_price = $1, cart_item_count = $2, cart_updated_at = NOW()
      WHERE cart_id = $3
    `;
    
    await client.query(updateCartQuery, [totalPrice, itemCount, cartId]);
    
    // Commit transaction
    await client.query('COMMIT');
    
    // Get formatted response
    const formattedCart = await getFormattedCart(cartId);
    
    res.status(201).json({
      success: true,
      message: 'Item added to cart',
      data: formattedCart
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Add to cart error:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to add item to cart',
      code: 'ADD_CART_ERROR',
      status: 500
    });
  } finally {
    client.release();
  }
});

// ============ GET /cart - Get Cart ============
/**
 * @swagger
 * /cart:
 *   get:
 *     tags:
 *       - Shopping Cart
 *     summary: Get current shopping cart
 *     description: |
 *       Retrieve the authenticated consumer's shopping cart with all items.
 *       Returns empty cart if no cart exists yet.
 *     operationId: getCart
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Shopping cart retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     cart_id:
 *                       type: integer
 *                       nullable: true
 *                     cart_item_count:
 *                       type: integer
 *                       example: 3
 *                     cart_total_price:
 *                       type: number
 *                       format: decimal
 *                       example: 250000.00
 *                     cart_items:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           item_id:
 *                             type: integer
 *                           product_id:
 *                             type: integer
 *                           product_name:
 *                             type: string
 *                           product_image_url:
 *                             type: string
 *                           product_category:
 *                             type: string
 *                           item_quantity:
 *                             type: integer
 *                           item_unit_price:
 *                             type: number
 *                             format: decimal
 *                           item_subtotal:
 *                             type: number
 *                             format: decimal
 *                           merchant_business_name:
 *                             type: string
 *                           merchant_credibility_score:
 *                             type: number
 *                     cart_created_at:
 *                       type: string
 *                       format: date-time
 *                       nullable: true
 *                     cart_updated_at:
 *                       type: string
 *                       format: date-time
 *                       nullable: true
 *       401:
 *         description: Unauthorized - consumer role required
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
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
 *                   example: GET_CART_ERROR
 */
router.get('/', verifyJWTMiddleware, authorizeMiddleware(['consumer']), async (req, res) => {
  try {
    const userId = req.user.user_id;
    
    const cartQuery = 'SELECT cart_id FROM shopping_carts WHERE cart_user_id = $1';
    const cartResult = await pool.query(cartQuery, [userId]);
    
    if (cartResult.rows.length === 0) {
      // Return empty cart
      return res.json({
        success: true,
        data: {
          cart_id: null,
          cart_item_count: 0,
          cart_total_price: 0,
          cart_items: [],
          cart_created_at: null,
          cart_updated_at: null
        }
      });
    }
    
    const cartId = cartResult.rows[0].cart_id;
    const formattedCart = await getFormattedCart(cartId);
    
    res.json({
      success: true,
      data: formattedCart
    });
  } catch (error) {
    console.error('Get cart error:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to retrieve cart',
      code: 'GET_CART_ERROR',
      status: 500
    });
  }
});

// ============ PUT /cart/items/{item_id} - Update Cart Item ============
/**
 * @swagger
 * /cart/items/{item_id}:
 *   put:
 *     tags:
 *       - Shopping Cart
 *     summary: Update cart item quantity
 *     description: |
 *       Modify quantity of an item in the cart.
 *       Set quantity to 0 to remove item.
 *       Validates stock availability.
 *     operationId: updateCartItem
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: item_id
 *         in: path
 *         required: true
 *         schema:
 *           type: integer
 *           example: 15
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - item_quantity
 *             properties:
 *               item_quantity:
 *                 type: integer
 *                 example: 5
 *                 minimum: 0
 *                 maximum: 100
 *                 description: New quantity (0 to remove item)
 *     responses:
 *       200:
 *         description: Cart item updated successfully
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
 *                   example: Cart item updated
 *                 data:
 *                   type: object
 *       400:
 *         description: Validation error (invalid quantity or insufficient stock)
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
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *       403:
 *         description: Forbidden - item doesn't belong to user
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
 *                   example: Unauthorized to modify this item
 *                 code:
 *                   type: string
 *                   example: UNAUTHORIZED
 *       404:
 *         description: Cart item not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                 code:
 *                   type: string
 *                   example: ITEM_NOT_FOUND
 */
router.put('/items/:item_id', verifyJWTMiddleware, authorizeMiddleware(['consumer']), async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { item_id } = req.params;
    const { item_quantity } = req.body;
    const userId = req.user.user_id;
    
    // Validation
    if (!item_quantity && item_quantity !== 0) {
      return res.status(400).json({
        error: true,
        message: 'item_quantity is required',
        code: 'MISSING_QUANTITY',
        status: 400
      });
    }
    
    const quantity = parseInt(item_quantity);
    
    if (quantity < 0 || quantity > 100) {
      return res.status(400).json({
        error: true,
        message: 'item_quantity must be between 0 and 100 (0 to remove)',
        code: 'INVALID_QUANTITY',
        status: 400
      });
    }
    
    await client.query('BEGIN');
    
    // Verify item belongs to user's cart
    const itemQuery = `
      SELECT ci.item_id, ci.item_product_id, sc.cart_id, sc.cart_user_id
      FROM cart_items ci
      JOIN shopping_carts sc ON ci.item_cart_id = sc.cart_id
      WHERE ci.item_id = $1
    `;
    
    const itemResult = await client.query(itemQuery, [item_id]);
    
    if (itemResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        error: true,
        message: 'Cart item not found',
        code: 'ITEM_NOT_FOUND',
        status: 404
      });
    }
    
    const item = itemResult.rows[0];
    
    if (item.cart_user_id !== userId) {
      await client.query('ROLLBACK');
      return res.status(403).json({
        error: true,
        message: 'Unauthorized to modify this item',
        code: 'UNAUTHORIZED',
        status: 403
      });
    }
    
    const cartId = item.cart_id;
    
    if (quantity === 0) {
      // Delete item
      const deleteQuery = 'DELETE FROM cart_items WHERE item_id = $1';
      await client.query(deleteQuery, [item_id]);
    } else {
      // Check product stock
      const productQuery = 'SELECT product_stock_quantity FROM products WHERE product_id = $1';
      const productResult = await client.query(productQuery, [item.item_product_id]);
      const availableStock = parseInt(productResult.rows[0].product_stock_quantity);
      
      if (availableStock < quantity) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          error: true,
          message: 'Insufficient stock available',
          code: 'INSUFFICIENT_STOCK',
          status: 400,
          details: { available: availableStock, requested: quantity }
        });
      }
      
      // Update item
      const updateQuery = 'UPDATE cart_items SET item_quantity = $1 WHERE item_id = $2';
      await client.query(updateQuery, [quantity, item_id]);
    }
    
    // Update cart totals
    const totalsQuery = `
      SELECT 
        COUNT(*) as item_count,
        COALESCE(SUM(item_quantity * item_unit_price), 0) as total_price
      FROM cart_items
      WHERE item_cart_id = $1
    `;
    
    const totalsResult = await client.query(totalsQuery, [cartId]);
    const itemCount = parseInt(totalsResult.rows[0].item_count) || 0;
    const totalPrice = parseFloat(totalsResult.rows[0].total_price) || 0;
    
    const updateCartQuery = `
      UPDATE shopping_carts
      SET cart_total_price = $1, cart_item_count = $2, cart_updated_at = NOW()
      WHERE cart_id = $3
    `;
    
    await client.query(updateCartQuery, [totalPrice, itemCount, cartId]);
    
    await client.query('COMMIT');
    
    const formattedCart = await getFormattedCart(cartId);
    
    res.json({
      success: true,
      message: 'Cart item updated',
      data: formattedCart
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Update cart item error:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to update cart item',
      code: 'UPDATE_ITEM_ERROR',
      status: 500
    });
  } finally {
    client.release();
  }
});

// ============ DELETE /cart/items/{item_id} - Remove Item ============
/**
 * @swagger
 * /cart/items/{item_id}:
 *   delete:
 *     tags:
 *       - Shopping Cart
 *     summary: Remove single item from cart
 *     description: Remove a specific item from the user's shopping cart
 *     operationId: removeCartItem
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: item_id
 *         in: path
 *         required: true
 *         schema:
 *           type: integer
 *           example: 15
 *     responses:
 *       200:
 *         description: Item removed successfully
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
 *                   example: Item removed from cart
 *                 data:
 *                   type: object
 *       401:
 *         description: Unauthorized - consumer role required
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *       403:
 *         description: Forbidden - item doesn't belong to user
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
 *                   example: Unauthorized to delete this item
 *       404:
 *         description: Cart item not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                 code:
 *                   type: string
 *                   example: ITEM_NOT_FOUND
 *       500:
 *         description: Server error
 */
router.delete('/items/:item_id', verifyJWTMiddleware, authorizeMiddleware(['consumer']), async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { item_id } = req.params;
    const userId = req.user.user_id;
    
    await client.query('BEGIN');
    
    // Verify item belongs to user's cart
    const itemQuery = `
      SELECT ci.item_id, sc.cart_id, sc.cart_user_id
      FROM cart_items ci
      JOIN shopping_carts sc ON ci.item_cart_id = sc.cart_id
      WHERE ci.item_id = $1
    `;
    
    const itemResult = await client.query(itemQuery, [item_id]);
    
    if (itemResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        error: true,
        message: 'Cart item not found',
        code: 'ITEM_NOT_FOUND',
        status: 404
      });
    }
    
    const item = itemResult.rows[0];
    
    if (item.cart_user_id !== userId) {
      await client.query('ROLLBACK');
      return res.status(403).json({
        error: true,
        message: 'Unauthorized to delete this item',
        code: 'UNAUTHORIZED',
        status: 403
      });
    }
    
    const cartId = item.cart_id;
    
    // Delete item
    const deleteQuery = 'DELETE FROM cart_items WHERE item_id = $1';
    await client.query(deleteQuery, [item_id]);
    
    // Update cart totals
    const totalsQuery = `
      SELECT 
        COUNT(*) as item_count,
        COALESCE(SUM(item_quantity * item_unit_price), 0) as total_price
      FROM cart_items
      WHERE item_cart_id = $1
    `;
    
    const totalsResult = await client.query(totalsQuery, [cartId]);
    const itemCount = parseInt(totalsResult.rows[0].item_count) || 0;
    const totalPrice = parseFloat(totalsResult.rows[0].total_price) || 0;
    
    const updateCartQuery = `
      UPDATE shopping_carts
      SET cart_total_price = $1, cart_item_count = $2, cart_updated_at = NOW()
      WHERE cart_id = $3
    `;
    
    await client.query(updateCartQuery, [totalPrice, itemCount, cartId]);
    
    await client.query('COMMIT');
    
    const formattedCart = await getFormattedCart(cartId);
    
    res.json({
      success: true,
      message: 'Item removed from cart',
      data: formattedCart
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Delete cart item error:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to remove item from cart',
      code: 'DELETE_ITEM_ERROR',
      status: 500
    });
  } finally {
    client.release();
  }
});

// ============ DELETE /cart - Clear Entire Cart ============
/**
 * @swagger
 * /cart:
 *   delete:
 *     tags:
 *       - Shopping Cart
 *     summary: Clear entire shopping cart
 *     description: |
 *       Remove all items from the user's shopping cart.
 *       Resets cart totals to 0 but keeps cart record.
 *     operationId: clearCart
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cart cleared successfully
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
 *                   example: Cart cleared successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     cart_id:
 *                       type: integer
 *                     cart_item_count:
 *                       type: integer
 *                       example: 0
 *                     cart_total_price:
 *                       type: number
 *                       example: 0
 *                     cart_items:
 *                       type: array
 *                       example: []
 *                     cart_created_at:
 *                       type: string
 *                       format: date-time
 *                     cart_updated_at:
 *                       type: string
 *                       format: date-time
 *       401:
 *         description: Unauthorized - consumer role required
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *       404:
 *         description: Cart not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                   example: Cart not found
 *                 code:
 *                   type: string
 *                   example: CART_NOT_FOUND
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
 *                   example: CLEAR_CART_ERROR
 */
router.delete('/', verifyJWTMiddleware, authorizeMiddleware(['consumer']), async (req, res) => {
  const client = await pool.connect();
  
  try {
    const userId = req.user.user_id;
    
    await client.query('BEGIN');
    
    // Get user's cart
    const cartQuery = 'SELECT cart_id FROM shopping_carts WHERE cart_user_id = $1';
    const cartResult = await client.query(cartQuery, [userId]);
    
    if (cartResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        error: true,
        message: 'Cart not found',
        code: 'CART_NOT_FOUND',
        status: 404
      });
    }
    
    const cartId = cartResult.rows[0].cart_id;
    
    // Delete all items
    const deleteItemsQuery = 'DELETE FROM cart_items WHERE item_cart_id = $1';
    await client.query(deleteItemsQuery, [cartId]);
    
    // Reset cart totals
    const updateCartQuery = `
      UPDATE shopping_carts
      SET cart_total_price = 0, cart_item_count = 0, cart_updated_at = NOW()
      WHERE cart_id = $1
    `;
    
    await client.query(updateCartQuery, [cartId]);
    
    await client.query('COMMIT');
    
    const formattedCart = await getFormattedCart(cartId);
    
    res.json({
      success: true,
      message: 'Cart cleared successfully',
      data: formattedCart
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Clear cart error:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to clear cart',
      code: 'CLEAR_CART_ERROR',
      status: 500
    });
  } finally {
    client.release();
  }
});

module.exports = router;