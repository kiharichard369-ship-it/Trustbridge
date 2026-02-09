// ========================================
// FILE: /backend/routes/authRoutes.js
// Authentication endpoints: Register and Login
// ========================================

const express = require('express');
const pool = require('../config/database');
const {
  generateToken,
  hashPassword,
  comparePasswords,
  isValidEmail,
  validatePasswordStrength
} = require('../utils/authUtils');
const { logLoginActivity, getClientIpAddress } = require('../utils/loggingUtils');

const router = express.Router();

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     tags:
 *       - Authentication
 *     summary: Register new user account
 *     description: Create a new user account for consumer, merchant, or admin roles. Password must be at least 8 characters with uppercase, lowercase, and number
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               user_email:
 *                 type: string
 *                 format: email
 *                 description: Unique email address for the account
 *                 example: user@example.com
 *               user_password:
 *                 type: string
 *                 format: password
 *                 description: Password (min 8 chars, must contain uppercase, lowercase, and number)
 *                 example: SecurePass123
 *               user_name:
 *                 type: string
 *                 description: Full name of the user
 *                 example: John Doe
 *               user_role:
 *                 type: string
 *                 enum: [consumer, merchant, admin]
 *                 description: User role for the account
 *                 example: consumer
 *             required:
 *               - user_email
 *               - user_password
 *               - user_name
 *               - user_role
 *     responses:
 *       201:
 *         description: User registered successfully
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
 *                   example: User registered successfully. Please login with your credentials.
 *                 user_id:
 *                   type: integer
 *                   example: 1
 *                 user_email:
 *                   type: string
 *                   example: user@example.com
 *                 user_name:
 *                   type: string
 *                   example: John Doe
 *                 user_role:
 *                   type: string
 *                   example: consumer
 *                 user_created_at:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Bad request - validation errors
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
 *                   enum: [MISSING_FIELDS, INVALID_EMAIL, EMAIL_TOO_LONG, WEAK_PASSWORD, INVALID_NAME, NAME_TOO_LONG, INVALID_ROLE]
 *       409:
 *         description: Email already registered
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
 *                   example: Email already registered. Please login or use a different email.
 *                 code:
 *                   type: string
 *                   example: EMAIL_ALREADY_EXISTS
 *       500:
 *         description: Internal server error
 */
router.post('/register', async (req, res) => {
  try {
    const { user_email, user_password, user_name, user_role } = req.body;

    // ============================================
    // VALIDATION
    // ============================================

    // Check required fields
    if (!user_email || !user_password || !user_name || !user_role) {
      return res.status(400).json({
        error: true,
        message: 'Missing required fields: user_email, user_password, user_name, user_role',
        code: 'MISSING_FIELDS'
      });
    }

    // Validate email format
    if (!isValidEmail(user_email)) {
      return res.status(400).json({
        error: true,
        message: 'Invalid email format',
        code: 'INVALID_EMAIL'
      });
    }

    // Validate email length
    if (user_email.length > 255) {
      return res.status(400).json({
        error: true,
        message: 'Email must be maximum 255 characters',
        code: 'EMAIL_TOO_LONG'
      });
    }

    // Validate password strength
    const passwordValidation = validatePasswordStrength(user_password);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        error: true,
        message: 'Password must be at least 8 characters with uppercase, lowercase, and number',
        code: 'WEAK_PASSWORD',
        strength: passwordValidation.strength,
        details: passwordValidation.message
      });
    }

    // Validate user_name
    if (!user_name || user_name.trim().length === 0) {
      return res.status(400).json({
        error: true,
        message: 'Name cannot be empty',
        code: 'INVALID_NAME'
      });
    }

    if (user_name.length > 255) {
      return res.status(400).json({
        error: true,
        message: 'Name must be maximum 255 characters',
        code: 'NAME_TOO_LONG'
      });
    }

    // Validate user_role
    const validRoles = ['consumer', 'merchant', 'admin'];
    if (!validRoles.includes(user_role)) {
      return res.status(400).json({
        error: true,
        message: `Invalid role. Must be one of: ${validRoles.join(', ')}`,
        code: 'INVALID_ROLE'
      });
    }

    // ============================================
    // CHECK IF USER ALREADY EXISTS
    // ============================================

    const userExists = await pool.query(
      'SELECT user_id FROM users WHERE user_email = $1',
      [user_email.toLowerCase()]
    );

    if (userExists.rows.length > 0) {
      return res.status(409).json({
        error: true,
        message: 'Email already registered. Please login or use a different email.',
        code: 'EMAIL_ALREADY_EXISTS'
      });
    }

    // ============================================
    // HASH PASSWORD
    // ============================================

    const hashedPassword = await hashPassword(user_password);

    // ============================================
    // CREATE USER IN DATABASE
    // ============================================

    const insertQuery = `
      INSERT INTO users 
      (user_email, user_password, user_name, user_role, user_status)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING user_id, user_email, user_name, user_role, user_created_at
    `;

    const values = [
      user_email.toLowerCase(),
      hashedPassword,
      user_name.trim(),
      user_role,
      'active'
    ];

    const result = await pool.query(insertQuery, values);
    const newUser = result.rows[0];

    console.log(`✓ New user registered: user_id=${newUser.user_id}, email=${newUser.user_email}, role=${user_role}`);

    // ============================================
    // RETURN SUCCESS RESPONSE
    // ============================================

    return res.status(201).json({
      success: true,
      message: 'User registered successfully. Please login with your credentials.',
      user_id: newUser.user_id,
      user_email: newUser.user_email,
      user_name: newUser.user_name,
      user_role: newUser.user_role,
      user_created_at: newUser.user_created_at
    });

  } catch (error) {
    console.error('Registration error:', error.message);
    return res.status(500).json({
      error: true,
      message: 'Internal server error during registration',
      code: 'REGISTRATION_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     tags:
 *       - Authentication
 *     summary: Authenticate user and get JWT token
 *     description: Login with email and password to receive a JWT authentication token valid for 24 hours. Logs all login attempts
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               user_email:
 *                 type: string
 *                 format: email
 *                 description: User email address
 *                 example: user@example.com
 *               user_password:
 *                 type: string
 *                 format: password
 *                 description: User password
 *                 example: SecurePass123
 *             required:
 *               - user_email
 *               - user_password
 *     responses:
 *       200:
 *         description: Login successful - JWT token returned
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
 *                   example: Login successful
 *                 user_id:
 *                   type: integer
 *                   example: 1
 *                 user_email:
 *                   type: string
 *                   example: user@example.com
 *                 user_name:
 *                   type: string
 *                   example: John Doe
 *                 user_role:
 *                   type: string
 *                   enum: [consumer, merchant, admin]
 *                   example: consumer
 *                 token:
 *                   type: string
 *                   description: JWT token for authentication in subsequent requests
 *                   example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *                 expiresIn:
 *                   type: string
 *                   example: 24h
 *       400:
 *         description: Missing required fields
 *       401:
 *         description: Invalid credentials or incorrect password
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
 *                   example: Invalid email or password
 *                 code:
 *                   type: string
 *                   example: INVALID_CREDENTIALS
 *       403:
 *         description: Account inactive or suspended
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
 *                   enum: [ACCOUNT_INACTIVE, ACCOUNT_SUSPENDED]
 *       500:
 *         description: Internal server error
 */
router.post('/login', async (req, res) => {
  try {
    const { user_email, user_password } = req.body;
    const ipAddress = getClientIpAddress(req);

    // ============================================
    // VALIDATION
    // ============================================

    if (!user_email || !user_password) {
      return res.status(400).json({
        error: true,
        message: 'Missing required fields: user_email, user_password',
        code: 'MISSING_FIELDS'
      });
    }

    // ============================================
    // FIND USER IN DATABASE
    // ============================================

    const userQuery = `
      SELECT user_id, user_email, user_password, user_name, user_role, user_status
      FROM users
      WHERE user_email = $1
    `;

    const userResult = await pool.query(userQuery, [user_email.toLowerCase()]);

    // ============================================
    // CHECK IF USER EXISTS
    // ============================================

    if (userResult.rows.length === 0) {
      // Log failed attempt
      await logLoginActivity(null, ipAddress, 'failed', 'User not found');
      return res.status(401).json({
        error: true,
        message: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS'
      });
    }

    const user = userResult.rows[0];

    // ============================================
    // CHECK ACCOUNT STATUS
    // ============================================

    if (user.user_status === 'inactive') {
      await logLoginActivity(user.user_id, ipAddress, 'failed', 'Account inactive');
      return res.status(403).json({
        error: true,
        message: 'Account is inactive. Please contact support.',
        code: 'ACCOUNT_INACTIVE'
      });
    }

    if (user.user_status === 'suspended') {
      await logLoginActivity(user.user_id, ipAddress, 'failed', 'Account suspended');
      return res.status(403).json({
        error: true,
        message: 'Account has been suspended. Please contact support.',
        code: 'ACCOUNT_SUSPENDED'
      });
    }

    // ============================================
    // VERIFY PASSWORD
    // ============================================

    const passwordMatch = await comparePasswords(user_password, user.user_password);

    if (!passwordMatch) {
      // Log failed attempt
      await logLoginActivity(user.user_id, ipAddress, 'failed', 'Invalid password');
      return res.status(401).json({
        error: true,
        message: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS'
      });
    }

    // ============================================
    // PASSWORD CORRECT - GENERATE TOKEN
    // ============================================

    const tokenPayload = {
      user_id: user.user_id,
      user_email: user.user_email,
      user_role: user.user_role
    };

    const token = generateToken(tokenPayload);

    // ============================================
    // LOG SUCCESSFUL LOGIN
    // ============================================

    await logLoginActivity(user.user_id, ipAddress, 'success');

    // ============================================
    // UPDATE user_updated_at timestamp
    // ============================================

    await pool.query(
      'UPDATE users SET user_updated_at = CURRENT_TIMESTAMP WHERE user_id = $1',
      [user.user_id]
    );

    console.log(`✓ Login successful: user_id=${user.user_id}, email=${user.user_email}, role=${user.user_role}`);

    // ============================================
    // RETURN TOKEN AND USER DATA
    // ============================================

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      user_id: user.user_id,
      user_email: user.user_email,
      user_name: user.user_name,
      user_role: user.user_role,
      token: token,
      expiresIn: '24h'
    });

  } catch (error) {
    console.error('Login error:', error.message);
    return res.status(500).json({
      error: true,
      message: 'Internal server error during login',
      code: 'LOGIN_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/auth/refresh-token:
 *   post:
 *     tags:
 *       - Authentication
 *     summary: Refresh JWT token
 *     description: Renew an existing JWT token to extend authentication session for another 24 hours
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               token:
 *                 type: string
 *                 description: Existing JWT token to refresh
 *                 example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *             required:
 *               - token
 *     responses:
 *       200:
 *         description: Token refreshed successfully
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
 *                   example: Token refreshed successfully
 *                 token:
 *                   type: string
 *                   example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *                 expiresIn:
 *                   type: string
 *                   example: 24h
 *       400:
 *         description: Token required for refresh
 *       401:
 *         description: Invalid or expired token
 *       500:
 *         description: Internal server error
 */
router.post('/refresh-token', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        error: true,
        message: 'Token required for refresh',
        code: 'TOKEN_REQUIRED'
      });
    }

    const { refreshToken } = require('../utils/authUtils');
    const newToken = refreshToken(token);

    return res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      token: newToken,
      expiresIn: '24h'
    });

  } catch (error) {
    return res.status(401).json({
      error: true,
      message: error.message,
      code: 'TOKEN_REFRESH_FAILED'
    });
  }
});

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     tags:
 *       - Authentication
 *     summary: Logout user
 *     description: Logout endpoint for client-side cleanup. Token should be removed from client storage. Logout is primarily client-side by removing the JWT token from localStorage
 *     responses:
 *       200:
 *         description: Logout successful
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
 *                   example: Logout successful. Please clear your local token.
 */
router.post('/logout', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Logout successful. Please clear your local token.'
  });
});

module.exports = router;