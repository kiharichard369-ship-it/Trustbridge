const express = require('express');
const pool = require('../config/database');
const upload = require('../config/multerConfig');
const { verifyJWTMiddleware, authorizeMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

// 🔧 BASE URL for images - Change this if deploying to production
const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';

/**
 * @swagger
 * /api/products:
 *   post:
 *     tags:
 *       - Products
 *     summary: Create new product
 *     description: Create a new product listing. Only authenticated merchants can create products. Merchant must have created merchant profile first
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               product_name:
 *                 type: string
 *                 description: Product name
 *                 example: iPhone 15 Pro
 *               product_description:
 *                 type: string
 *                 description: Detailed product description (optional)
 *                 example: Latest iPhone with advanced features
 *               product_category:
 *                 type: string
 *                 enum: [electronics, fashion, home_garden, books_media, health_beauty, automotive]
 *                 description: Product category
 *                 example: electronics
 *               product_price:
 *                 type: number
 *                 format: float
 *                 description: Product price (must be > 0)
 *                 example: 99999.99
 *               product_stock_quantity:
 *                 type: integer
 *                 description: Available stock quantity
 *                 example: 15
 *             required:
 *               - product_name
 *               - product_category
 *               - product_price
 *               - product_stock_quantity
 *     responses:
 *       201:
 *         description: Product created successfully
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
 *                   example: Product created successfully
 *                 product:
 *                   type: object
 *                   properties:
 *                     product_id:
 *                       type: integer
 *                     product_name:
 *                       type: string
 *                     product_category:
 *                       type: string
 *                     product_price:
 *                       type: number
 *                     product_stock_quantity:
 *                       type: integer
 *                     product_created_at:
 *                       type: string
 *                       format: date-time
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Merchant profile not found
 *       500:
 *         description: Internal server error
 */
router.post('/', verifyJWTMiddleware, authorizeMiddleware(['merchant']), async (req, res) => {
  try {
    const { product_name, product_description, product_category, product_price, product_stock_quantity } = req.body;
    const user_id = req.user.user_id;

    // Get merchant_id
    const merchantQuery = `
      SELECT merchant_id FROM merchant_profiles WHERE merchant_user_id = $1
    `;
    const merchantResult = await pool.query(merchantQuery, [user_id]);

    if (merchantResult.rows.length === 0) {
      return res.status(403).json({
        error: true,
        message: 'Create merchant profile first',
        code: 'NO_PROFILE'
      });
    }

    const merchant_id = merchantResult.rows[0].merchant_id;

    // Validation
    const validCategories = ['electronics', 'fashion', 'home_garden', 'books_media', 'health_beauty', 'automotive'];

    if (!product_name || !product_category || product_price === undefined || product_stock_quantity === undefined) {
      return res.status(400).json({
        error: true,
        message: 'Missing required fields',
        code: 'MISSING_FIELDS'
      });
    }

    if (product_name.length > 255) {
      return res.status(400).json({
        error: true,
        message: 'Product name too long',
        code: 'NAME_TOO_LONG'
      });
    }

    if (!validCategories.includes(product_category)) {
      return res.status(400).json({
        error: true,
        message: `Invalid category. Must be: ${validCategories.join(', ')}`,
        code: 'INVALID_CATEGORY'
      });
    }

    // Convert and validate price
    const price = parseFloat(product_price);
    if (isNaN(price) || price <= 0) {
      return res.status(400).json({
        error: true,
        message: 'Price must be a valid number greater than 0',
        code: 'INVALID_PRICE'
      });
    }

    // Convert and validate stock quantity
    const stock = parseInt(product_stock_quantity, 10);
    if (isNaN(stock) || stock < 0) {
      return res.status(400).json({
        error: true,
        message: 'Stock quantity must be a valid non-negative integer',
        code: 'INVALID_STOCK'
      });
    }

    // Create product
    const insertQuery = `
      INSERT INTO products 
      (product_merchant_id, product_name, product_description, product_category, product_price, product_stock_quantity)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING product_id, product_name, product_category, product_price, product_stock_quantity, product_created_at
    `;

    const result = await pool.query(insertQuery, [
      merchant_id,
      product_name,
      product_description || null,
      product_category,
      price,
      stock
    ]);

    const product = result.rows[0];

    console.log(`✓ Product created: product_id=${product.product_id}`);

    return res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product
    });

  } catch (error) {
    console.error('Product creation error:', error.message);
    return res.status(500).json({
      error: true,
      message: 'Failed to create product',
      code: 'CREATION_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/products:
 *   get:
 *     tags:
 *       - Products
 *     summary: Get all products with filtering and pagination
 *     description: Retrieve active products from verified merchants. Supports filtering by category, merchant, and search term
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *           enum: [electronics, fashion, home_garden, books_media, health_beauty, automotive]
 *         description: Filter by product category
 *       - in: query
 *         name: merchant_id
 *         schema:
 *           type: integer
 *         description: Filter by specific merchant ID
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by product name or description (case-insensitive)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 100
 *         description: Number of products per page
 *     responses:
 *       200:
 *         description: Products list retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 products:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       product_id:
 *                         type: integer
 *                       product_name:
 *                         type: string
 *                       product_description:
 *                         type: string
 *                       product_category:
 *                         type: string
 *                       product_price:
 *                         type: number
 *                       product_stock_quantity:
 *                         type: integer
 *                       merchant_business_name:
 *                         type: string
 *                       merchant_credibility_score:
 *                         type: number
 *                       product_image_url:
 *                         type: string
 *                       product_created_at:
 *                         type: string
 *                         format: date-time
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                     pages:
 *                       type: integer
 *                     current_page:
 *                       type: integer
 *                     per_page:
 *                       type: integer
 *       500:
 *         description: Internal server error
 */
router.get('/', async (req, res) => {
  try {
    const { category, merchant_id, search, page = 1, limit = 10 } = req.query;

    let query = `
      SELECT 
        p.product_id,
        p.product_name,
        p.product_description,
        p.product_category,
        p.product_price,
        p.product_stock_quantity,
        p.product_created_at,
        m.merchant_business_name,
        m.merchant_credibility_score,
        (SELECT image_url FROM product_images WHERE image_product_id = p.product_id AND image_is_primary = true LIMIT 1) as product_image_url
      FROM products p
      JOIN merchant_profiles m ON p.product_merchant_id = m.merchant_id
      WHERE p.product_status = 'active' AND m.merchant_verification_status = 'verified'
    `;

    const filters = [];

    if (category) {
      filters.push(`p.product_category = '${category}'`);
    }

    if (merchant_id) {
      filters.push(`p.product_merchant_id = ${parseInt(merchant_id)}`);
    }

    if (search) {
      const searchTerm = search.replace(/'/g, "''");
      filters.push(`(p.product_name ILIKE '%${searchTerm}%' OR p.product_description ILIKE '%${searchTerm}%')`);
    }

    if (filters.length > 0) {
      query += ' AND ' + filters.join(' AND ');
    }

    query += ` ORDER BY p.product_created_at DESC LIMIT $1 OFFSET $2`;

    const pageNum = Math.max(1, parseInt(page));
    const pageSize = Math.min(100, Math.max(1, parseInt(limit)));
    const offset = (pageNum - 1) * pageSize;

    const result = await pool.query(query, [pageSize, offset]);

    // Count
    let countQuery = `SELECT COUNT(*) FROM products p JOIN merchant_profiles m ON p.product_merchant_id = m.merchant_id WHERE p.product_status = 'active' AND m.merchant_verification_status = 'verified'`;
    if (filters.length > 0) {
      countQuery += ' AND ' + filters.join(' AND ');
    }

    const countResult = await pool.query(countQuery);
    const total = parseInt(countResult.rows[0].count);

    return res.status(200).json({
      success: true,
      products: result.rows,
      pagination: {
        total,
        pages: Math.ceil(total / pageSize),
        current_page: pageNum,
        per_page: pageSize
      }
    });

  } catch (error) {
    console.error('Get products error:', error.message);
    return res.status(500).json({
      error: true,
      message: 'Failed to fetch products',
      code: 'FETCH_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/products/{product_id}:
 *   get:
 *     tags:
 *       - Products
 *     summary: Get product details
 *     description: Retrieve detailed information about a specific product including all images and merchant information
 *     parameters:
 *       - in: path
 *         name: product_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Product ID
 *     responses:
 *       200:
 *         description: Product details retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 product:
 *                   type: object
 *                   properties:
 *                     product_id:
 *                       type: integer
 *                     product_name:
 *                       type: string
 *                     product_description:
 *                       type: string
 *                     product_category:
 *                       type: string
 *                     product_price:
 *                       type: number
 *                     product_stock_quantity:
 *                       type: integer
 *                     merchant_business_name:
 *                       type: string
 *                     merchant_location:
 *                       type: string
 *                     merchant_credibility_score:
 *                       type: number
 *                     product_images:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           image_id:
 *                             type: integer
 *                           image_url:
 *                             type: string
 *                           image_alt_text:
 *                             type: string
 *                           image_is_primary:
 *                             type: boolean
 *       404:
 *         description: Product not found
 *       500:
 *         description: Internal server error
 */
router.get('/:product_id', async (req, res) => {
  try {
    const { product_id } = req.params;

    const query = `
      SELECT 
        p.*,
        m.merchant_business_name,
        m.merchant_location,
        m.merchant_credibility_score
      FROM products p
      JOIN merchant_profiles m ON p.product_merchant_id = m.merchant_id
      WHERE p.product_id = $1
    `;

    const result = await pool.query(query, [product_id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: true,
        message: 'Product not found',
        code: 'NOT_FOUND'
      });
    }

    const product = result.rows[0];

    // Get images
    const imagesQuery = `
      SELECT image_id, image_url, image_alt_text, image_is_primary
      FROM product_images
      WHERE image_product_id = $1
      ORDER BY image_is_primary DESC, image_uploaded_at ASC
    `;

    const imagesResult = await pool.query(imagesQuery, [product_id]);

    return res.status(200).json({
      success: true,
      product: {
        ...product,
        product_images: imagesResult.rows
      }
    });

  } catch (error) {
    console.error('Get product error:', error.message);
    return res.status(500).json({
      error: true,
      message: 'Failed to fetch product',
      code: 'FETCH_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/products/{product_id}:
 *   put:
 *     tags:
 *       - Products
 *     summary: Update product information
 *     description: Update product details. Only the merchant owner can update their products. At least one field must be provided
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: product_id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               product_name:
 *                 type: string
 *               product_description:
 *                 type: string
 *               product_category:
 *                 type: string
 *                 enum: [electronics, fashion, home_garden, books_media, health_beauty, automotive]
 *               product_price:
 *                 type: number
 *               product_stock_quantity:
 *                 type: integer
 *               product_status:
 *                 type: string
 *                 enum: [active, inactive, discontinued]
 *     responses:
 *       200:
 *         description: Product updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not product owner
 *       500:
 *         description: Internal server error
 */
router.put('/:product_id', verifyJWTMiddleware, authorizeMiddleware(['merchant']), async (req, res) => {
  try {
    const { product_id } = req.params;
    const user_id = req.user.user_id;
    const { product_name, product_description, product_category, product_price, product_stock_quantity, product_status } = req.body;

    // Verify ownership
    const ownershipQuery = `
      SELECT p.product_id FROM products p
      JOIN merchant_profiles m ON p.product_merchant_id = m.merchant_id
      WHERE p.product_id = $1 AND m.merchant_user_id = $2
    `;

    const ownership = await pool.query(ownershipQuery, [product_id, user_id]);

    if (ownership.rows.length === 0) {
      return res.status(403).json({
        error: true,
        message: 'Cannot update other merchants products',
        code: 'UNAUTHORIZED'
      });
    }

    const updates = [];
    const values = [product_id];
    let paramCount = 2;

    if (product_name) {
      updates.push(`product_name = $${paramCount}`);
      values.push(product_name);
      paramCount++;
    }

    if (product_description) {
      updates.push(`product_description = $${paramCount}`);
      values.push(product_description);
      paramCount++;
    }

    if (product_category) {
      const validCategories = ['electronics', 'fashion', 'home_garden', 'books_media', 'health_beauty', 'automotive'];
      if (!validCategories.includes(product_category)) {
        return res.status(400).json({
          error: true,
          message: 'Invalid category',
          code: 'INVALID_CATEGORY'
        });
      }
      updates.push(`product_category = $${paramCount}`);
      values.push(product_category);
      paramCount++;
    }

    if (product_price) {
      if (product_price <= 0) {
        return res.status(400).json({
          error: true,
          message: 'Price must be > 0',
          code: 'INVALID_PRICE'
        });
      }
      updates.push(`product_price = $${paramCount}`);
      values.push(product_price);
      paramCount++;
    }

    if (product_stock_quantity !== undefined) {
      updates.push(`product_stock_quantity = $${paramCount}`);
      values.push(product_stock_quantity);
      paramCount++;
    }

    if (product_status) {
      const validStatus = ['active', 'inactive', 'discontinued'];
      if (!validStatus.includes(product_status)) {
        return res.status(400).json({
          error: true,
          message: 'Invalid status',
          code: 'INVALID_STATUS'
        });
      }
      updates.push(`product_status = $${paramCount}`);
      values.push(product_status);
      paramCount++;
    }

    if (updates.length === 0) {
      return res.status(400).json({
        error: true,
        message: 'No fields to update',
        code: 'NO_UPDATES'
      });
    }

    updates.push(`product_updated_at = CURRENT_TIMESTAMP`);

    const updateQuery = `
      UPDATE products
      SET ${updates.join(', ')}
      WHERE product_id = $1
      RETURNING product_id, product_name, product_category, product_price, product_status
    `;

    const result = await pool.query(updateQuery, values);

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      product: result.rows[0]
    });

  } catch (error) {
    console.error('Update product error:', error.message);
    return res.status(500).json({
      error: true,
      message: 'Failed to update product',
      code: 'UPDATE_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/products/{product_id}:
 *   delete:
 *     tags:
 *       - Products
 *     summary: Delete product
 *     description: Soft delete a product. Only the merchant owner can delete their products. Product status is set to inactive
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: product_id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Product deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not product owner
 *       500:
 *         description: Internal server error
 */
router.delete('/:product_id', verifyJWTMiddleware, authorizeMiddleware(['merchant']), async (req, res) => {
  try {
    const { product_id } = req.params;
    const user_id = req.user.user_id;

    const ownershipQuery = `
      SELECT p.product_id FROM products p
      JOIN merchant_profiles m ON p.product_merchant_id = m.merchant_id
      WHERE p.product_id = $1 AND m.merchant_user_id = $2
    `;

    const ownership = await pool.query(ownershipQuery, [product_id, user_id]);

    if (ownership.rows.length === 0) {
      return res.status(403).json({
        error: true,
        message: 'Cannot delete other merchants products',
        code: 'UNAUTHORIZED'
      });
    }

    await pool.query(
      'UPDATE products SET product_status = $1, product_updated_at = CURRENT_TIMESTAMP WHERE product_id = $2',
      ['inactive', product_id]
    );

    return res.status(200).json({
      success: true,
      message: 'Product deleted successfully'
    });

  } catch (error) {
    console.error('Delete product error:', error.message);
    return res.status(500).json({
      error: true,
      message: 'Failed to delete product',
      code: 'DELETE_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/products/{product_id}/images:
 *   post:
 *     tags:
 *       - Products
 *     summary: Upload product image
 *     description: Upload image for a product. Only merchant owner can upload. Accepts JPEG, PNG, GIF, WebP (max 5MB). Can set as primary image
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: product_id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Image file (JPEG, PNG, GIF, WebP, max 5MB)
 *               image_alt_text:
 *                 type: string
 *                 description: Alt text for accessibility (optional)
 *               image_is_primary:
 *                 type: boolean
 *                 description: Set as primary product image (optional, true or false)
 *             required:
 *               - image
 *     responses:
 *       201:
 *         description: Image uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 image:
 *                   type: object
 *                   properties:
 *                     image_id:
 *                       type: integer
 *                     image_url:
 *                       type: string
 *                     image_is_primary:
 *                       type: boolean
 *       400:
 *         description: No image file provided
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not product owner
 *       500:
 *         description: Internal server error
 */
router.post('/:product_id/images', verifyJWTMiddleware, authorizeMiddleware(['merchant']), upload.single('image'), async (req, res) => {
  try {
    const { product_id } = req.params;
    const user_id = req.user.user_id;
    const { image_alt_text, image_is_primary } = req.body;

    if (!req.file) {
      return res.status(400).json({
        error: true,
        message: 'No image file provided',
        code: 'NO_FILE'
      });
    }

    // Verify ownership
    const ownershipQuery = `
      SELECT p.product_id FROM products p
      JOIN merchant_profiles m ON p.product_merchant_id = m.merchant_id
      WHERE p.product_id = $1 AND m.merchant_user_id = $2
    `;

    const ownership = await pool.query(ownershipQuery, [product_id, user_id]);

    if (ownership.rows.length === 0) {
      return res.status(403).json({
        error: true,
        message: 'Cannot upload to other merchants products',
        code: 'UNAUTHORIZED'
      });
    }

    // If primary, unset other primaries
    if (image_is_primary === 'true') {
      await pool.query(
        'UPDATE product_images SET image_is_primary = false WHERE image_product_id = $1',
        [product_id]
      );
    }

    // 🔧 FIXED: Use full URL instead of relative path
    const imageUrl = `${BASE_URL}/uploads/products/${user_id}/${req.file.filename}`;

    // Insert image record
    const insertQuery = `
      INSERT INTO product_images 
      (image_product_id, image_url, image_alt_text, image_is_primary)
      VALUES ($1, $2, $3, $4)
      RETURNING image_id, image_url, image_is_primary
    `;

    const result = await pool.query(insertQuery, [
      product_id,
      imageUrl,
      image_alt_text || null,
      image_is_primary === 'true'
    ]);

    console.log(`✓ Image uploaded: image_id=${result.rows[0].image_id}`);
    console.log(`  Image URL: ${imageUrl}`);

    return res.status(201).json({
      success: true,
      message: 'Image uploaded successfully',
      image: result.rows[0]
    });

  } catch (error) {
    console.error('Upload image error:', error.message);
    return res.status(500).json({
      error: true,
      message: 'Failed to upload image',
      code: 'UPLOAD_ERROR'
    });
  }
});

module.exports = router;