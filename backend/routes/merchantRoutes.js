const express = require('express');
const pool = require('../config/database');
const { verifyJWTMiddleware, authorizeMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * @swagger
 * /api/merchant/register:
 *   post:
 *     tags:
 *       - Merchant Management
 *     summary: Create merchant business profile
 *     description: Register a merchant business profile. Only users with merchant role can access. Creates merchant profile and verification request
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               merchant_business_name:
 *                 type: string
 *                 description: Official business name
 *                 example: TechStore Kenya
 *               merchant_business_registration:
 *                 type: string
 *                 description: Unique business registration number
 *                 example: BRN12345
 *               merchant_phone_number:
 *                 type: string
 *                 description: Business phone number in format +254XXXXXXXXX or 0XXXXXXXXX
 *                 example: +254701234567
 *               merchant_location:
 *                 type: string
 *                 description: Business location/address (optional)
 *                 example: Nairobi, Kenya
 *               merchant_description:
 *                 type: string
 *                 description: Business description (max 1000 characters, optional)
 *                 example: We specialize in selling quality electronics and gadgets
 *             required:
 *               - merchant_business_name
 *               - merchant_business_registration
 *               - merchant_phone_number
 *     responses:
 *       201:
 *         description: Merchant profile created successfully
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
 *                   example: Merchant profile created. Awaiting admin verification.
 *                 merchant:
 *                   type: object
 *                   properties:
 *                     merchant_id:
 *                       type: integer
 *                     merchant_business_name:
 *                       type: string
 *                     merchant_verification_status:
 *                       type: string
 *                       enum: [pending, verified, rejected, suspended]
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
 *                   enum: [MISSING_FIELDS, NAME_TOO_LONG, INVALID_PHONE]
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *       403:
 *         description: Forbidden - User is not a merchant
 *       409:
 *         description: Profile or registration already exists
 *       500:
 *         description: Internal server error
 */
router.post('/register', verifyJWTMiddleware, authorizeMiddleware(['merchant']), async (req, res) => {
  try {
    const { merchant_business_name, merchant_business_registration, merchant_phone_number, merchant_location, merchant_description } = req.body;
    const user_id = req.user.user_id;

    // Validation
    if (!merchant_business_name || !merchant_business_registration || !merchant_phone_number) {
      return res.status(400).json({
        error: true,
        message: 'Missing required fields',
        code: 'MISSING_FIELDS'
      });
    }

    if (merchant_business_name.length > 255) {
      return res.status(400).json({
        error: true,
        message: 'Business name too long (max 255)',
        code: 'NAME_TOO_LONG'
      });
    }

    const phoneRegex = /^(\+254|0)[0-9]{9}$/;
    if (!phoneRegex.test(merchant_phone_number.replace(/\s/g, ''))) {
      return res.status(400).json({
        error: true,
        message: 'Invalid phone format (+254XXXXXXXXX or 0XXXXXXXXX)',
        code: 'INVALID_PHONE'
      });
    }

    // Check if merchant profile already exists
    const existingQuery = `
      SELECT merchant_id FROM merchant_profiles WHERE merchant_user_id = $1
    `;
    const existingResult = await pool.query(existingQuery, [user_id]);

    if (existingResult.rows.length > 0) {
      return res.status(409).json({
        error: true,
        message: 'Merchant profile already exists',
        code: 'PROFILE_EXISTS'
      });
    }

    // Check registration uniqueness
    const regQuery = `
      SELECT merchant_id FROM merchant_profiles 
      WHERE merchant_business_registration = $1
    `;
    const regResult = await pool.query(regQuery, [merchant_business_registration]);

    if (regResult.rows.length > 0) {
      return res.status(409).json({
        error: true,
        message: 'Business registration already registered',
        code: 'REG_EXISTS'
      });
    }

    // Create merchant profile
    const merchantQuery = `
      INSERT INTO merchant_profiles 
      (merchant_user_id, merchant_business_name, merchant_business_registration, merchant_phone_number, merchant_location, merchant_description)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING merchant_id, merchant_business_name, merchant_verification_status
    `;

    const merchantResult = await pool.query(merchantQuery, [
      user_id,
      merchant_business_name,
      merchant_business_registration,
      merchant_phone_number,
      merchant_location || null,
      merchant_description || null
    ]);

    const merchant = merchantResult.rows[0];

    // Create verification request
    await pool.query(
      'INSERT INTO verification_requests (verification_merchant_id) VALUES ($1)',
      [merchant.merchant_id]
    );

    console.log(`✓ Merchant profile created: merchant_id=${merchant.merchant_id}`);

    return res.status(201).json({
      success: true,
      message: 'Merchant profile created. Awaiting admin verification.',
      merchant
    });

  } catch (error) {
    console.error('Merchant registration error:', error.message);
    return res.status(500).json({
      error: true,
      message: 'Merchant registration failed',
      code: 'REG_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/merchant/profile:
 *   get:
 *     tags:
 *       - Merchant Management
 *     summary: Get merchant's own profile
 *     description: Retrieve the authenticated merchant's business profile details including verification status and credibility score
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Merchant profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 merchant:
 *                   type: object
 *                   properties:
 *                     merchant_id:
 *                       type: integer
 *                     merchant_business_name:
 *                       type: string
 *                     merchant_phone_number:
 *                       type: string
 *                     merchant_location:
 *                       type: string
 *                     merchant_description:
 *                       type: string
 *                     merchant_verification_status:
 *                       type: string
 *                       enum: [pending, verified, rejected, suspended]
 *                     merchant_credibility_score:
 *                       type: number
 *                       format: float
 *                       description: Score from 0.0 to 5.0 (only set when verified)
 *                     merchant_created_at:
 *                       type: string
 *                       format: date-time
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *       403:
 *         description: Forbidden - User is not a merchant
 *       404:
 *         description: Merchant profile not found
 *       500:
 *         description: Internal server error
 */
router.get('/profile', verifyJWTMiddleware, authorizeMiddleware(['merchant']), async (req, res) => {
  try {
    const user_id = req.user.user_id;

    const query = `
      SELECT 
        merchant_id, merchant_business_name, merchant_phone_number, 
        merchant_location, merchant_description, merchant_verification_status, 
        merchant_credibility_score, merchant_created_at
      FROM merchant_profiles
      WHERE merchant_user_id = $1
    `;

    const result = await pool.query(query, [user_id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: true,
        message: 'Merchant profile not found',
        code: 'NOT_FOUND'
      });
    }

    return res.status(200).json({
      success: true,
      merchant: result.rows[0]
    });

  } catch (error) {
    console.error('Get profile error:', error.message);
    return res.status(500).json({
      error: true,
      message: 'Failed to fetch profile',
      code: 'FETCH_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/merchant/profile:
 *   put:
 *     tags:
 *       - Merchant Management
 *     summary: Update merchant's profile information
 *     description: Update merchant business details. At least one field must be provided for update
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               merchant_business_name:
 *                 type: string
 *                 description: Updated business name
 *               merchant_phone_number:
 *                 type: string
 *                 description: Updated phone number
 *               merchant_location:
 *                 type: string
 *                 description: Updated location/address
 *               merchant_description:
 *                 type: string
 *                 description: Updated business description (max 1000 chars)
 *     responses:
 *       200:
 *         description: Profile updated successfully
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
 *                   example: Profile updated successfully
 *                 merchant:
 *                   type: object
 *                   properties:
 *                     merchant_id:
 *                       type: integer
 *                     merchant_business_name:
 *                       type: string
 *                     merchant_verification_status:
 *                       type: string
 *       400:
 *         description: Validation error or no fields to update
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not a merchant
 *       404:
 *         description: Merchant profile not found
 *       500:
 *         description: Internal server error
 */
router.put('/profile', verifyJWTMiddleware, authorizeMiddleware(['merchant']), async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { merchant_business_name, merchant_phone_number, merchant_location, merchant_description } = req.body;

    const existingQuery = `
      SELECT merchant_id FROM merchant_profiles WHERE merchant_user_id = $1
    `;
    const existing = await pool.query(existingQuery, [user_id]);

    if (existing.rows.length === 0) {
      return res.status(404).json({
        error: true,
        message: 'Merchant profile not found',
        code: 'NOT_FOUND'
      });
    }

    const merchant_id = existing.rows[0].merchant_id;
    const updates = [];
    const values = [merchant_id];
    let paramCount = 2;

    if (merchant_business_name) {
      updates.push(`merchant_business_name = $${paramCount}`);
      values.push(merchant_business_name);
      paramCount++;
    }

    if (merchant_phone_number) {
      const phoneRegex = /^(\+254|0)[0-9]{9}$/;
      if (!phoneRegex.test(merchant_phone_number.replace(/\s/g, ''))) {
        return res.status(400).json({
          error: true,
          message: 'Invalid phone format',
          code: 'INVALID_PHONE'
        });
      }
      updates.push(`merchant_phone_number = $${paramCount}`);
      values.push(merchant_phone_number);
      paramCount++;
    }

    if (merchant_location) {
      updates.push(`merchant_location = $${paramCount}`);
      values.push(merchant_location);
      paramCount++;
    }

    if (merchant_description) {
      if (merchant_description.length > 1000) {
        return res.status(400).json({
          error: true,
          message: 'Description too long (max 1000)',
          code: 'DESC_TOO_LONG'
        });
      }
      updates.push(`merchant_description = $${paramCount}`);
      values.push(merchant_description);
      paramCount++;
    }

    if (updates.length === 0) {
      return res.status(400).json({
        error: true,
        message: 'No fields to update',
        code: 'NO_UPDATES'
      });
    }

    updates.push(`merchant_updated_at = CURRENT_TIMESTAMP`);

    const updateQuery = `
      UPDATE merchant_profiles
      SET ${updates.join(', ')}
      WHERE merchant_id = $1
      RETURNING merchant_id, merchant_business_name, merchant_verification_status
    `;

    const result = await pool.query(updateQuery, values);

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      merchant: result.rows[0]
    });

  } catch (error) {
    console.error('Update profile error:', error.message);
    return res.status(500).json({
      error: true,
      message: 'Failed to update profile',
      code: 'UPDATE_ERROR'
    });
  }
});

module.exports = router;