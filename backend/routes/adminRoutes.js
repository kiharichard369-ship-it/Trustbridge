const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { verifyToken, authorize } = require('../utils/authUtils');
const auditService = require('../services/auditService');
const reportingService = require('../services/reportingService');
const analyticsService = require('../services/analyticsService');

// Middleware: Verify admin role
const adminOnly = [verifyToken, authorize(['admin'])];

// Helper function to get admin from token
const getAdminId = (req) => req.user.user_id;
const getClientIp = (req) => req.ip || req.connection.remoteAddress;

/**
 * @swagger
 * /api/admin/stats:
 *   get:
 *     tags:
 *       - Admin Dashboard
 *     summary: Get admin dashboard statistics
 *     description: Retrieve quick overview statistics for the admin dashboard including user counts, verification requests, products, and fraud alerts
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                   example: false
 *                 data:
 *                   type: object
 *                   properties:
 *                     total_users:
 *                       type: integer
 *                       example: 15
 *                     total_merchants:
 *                       type: integer
 *                       example: 5
 *                     pending_verifications:
 *                       type: integer
 *                       example: 2
 *                     total_products:
 *                       type: integer
 *                       example: 42
 *                     fraud_alerts_pending:
 *                       type: integer
 *                       example: 3
 *                     failed_logins_today:
 *                       type: integer
 *                       example: 5
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *       403:
 *         description: Forbidden - User is not an admin
 *       500:
 *         description: Internal server error
 */
router.get('/stats', adminOnly, async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM merchant_profiles WHERE merchant_verification_status = 'verified') as total_merchants,
        (SELECT COUNT(*) FROM verification_requests WHERE verification_status = 'pending') as pending_verifications,
        (SELECT COUNT(*) FROM products) as total_products,
        (SELECT COUNT(*) FROM fraud_flags WHERE fraud_action_taken = 'none') as fraud_alerts_pending,
        (SELECT COUNT(*) FROM login_logs WHERE login_timestamp >= NOW() - INTERVAL '1 day' AND login_status = 'failed') as failed_logins_today
    `);

    res.json({
      error: false,
      data: stats.rows[0]
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to fetch admin statistics',
      code: 'STAT_FETCH_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/admin/users:
 *   get:
 *     tags:
 *       - Admin Users Management
 *     summary: List all system users with filtering and pagination
 *     description: Retrieve a paginated list of all users in the system. Can be filtered by role, status, and search term
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [consumer, merchant, admin]
 *         description: Filter users by role
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, suspended]
 *         description: Filter users by account status
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search users by email or name
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Users list retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an admin
 *       500:
 *         description: Internal server error
 */
router.get('/users', adminOnly, async (req, res) => {
  try {
    const { role, status, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM users WHERE 1=1';
    const values = [];
    let paramCount = 1;

    if (role) {
      query += ` AND user_role = $${paramCount}`;
      values.push(role);
      paramCount++;
    }

    if (status) {
      query += ` AND user_status = $${paramCount}`;
      values.push(status);
      paramCount++;
    }

    if (search) {
      query += ` AND (user_email ILIKE $${paramCount} OR user_name ILIKE $${paramCount})`;
      values.push(`%${search}%`);
      paramCount++;
    }

    query += ` ORDER BY user_created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);

    const countQuery = `SELECT COUNT(*) as total FROM users WHERE 1=1`;
    const countResult = await pool.query(countQuery);

    await auditService.logAction(
      getAdminId(req),
      'LIST_USERS',
      'users',
      null,
      { filters: { role, status, search } },
      null,
      null,
      getClientIp(req),
      req.get('user-agent')
    );

    res.json({
      error: false,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].total),
        pages: Math.ceil(countResult.rows[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to fetch users',
      code: 'USER_FETCH_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/admin/users/{user_id}/grant-admin:
 *   post:
 *     tags:
 *       - Admin Users Management
 *     summary: Grant admin privileges to a user
 *     description: Promote a user to admin role. Only existing admins can perform this action
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: user_id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Admin privileges granted successfully
 *       400:
 *         description: User is already an admin
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an admin
 *       404:
 *         description: User not found
 *       500:
 *         description: Internal server error
 */
router.post('/users/:user_id/grant-admin', adminOnly, async (req, res) => {
  try {
    const { user_id } = req.params;

    const userResult = await pool.query('SELECT * FROM users WHERE user_id = $1', [user_id]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({
        error: true,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    const user = userResult.rows[0];

    if (user.user_role === 'admin') {
      return res.status(400).json({
        error: true,
        message: 'User is already an admin',
        code: 'ALREADY_ADMIN'
      });
    }

    const oldRole = user.user_role;

    await pool.query(
      'UPDATE users SET user_role = $1, user_updated_at = NOW() WHERE user_id = $2',
      ['admin', user_id]
    );

    await auditService.logAction(
      getAdminId(req),
      'GRANT_ADMIN',
      'users',
      parseInt(user_id),
      { granted_to_user: user.user_email },
      { user_role: oldRole },
      { user_role: 'admin' },
      getClientIp(req),
      req.get('user-agent')
    );

    res.json({
      error: false,
      message: 'Admin privileges granted successfully',
      data: { user_id, new_role: 'admin' }
    });
  } catch (error) {
    console.error('Error granting admin privileges:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to grant admin privileges',
      code: 'GRANT_ADMIN_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/admin/verification-requests:
 *   get:
 *     tags:
 *       - Admin Verification
 *     summary: List merchant verification requests
 *     description: Retrieve merchant verification requests with detailed merchant information
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, approved, rejected]
 *           default: pending
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Verification requests list
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an admin
 *       500:
 *         description: Internal server error
 */
router.get('/verification-requests', adminOnly, async (req, res) => {
  try {
    const { status = 'pending', page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const result = await pool.query(`
      SELECT 
        vr.*,
        m.merchant_business_name,
        m.merchant_phone_number,
        m.merchant_business_registration,
        m.merchant_location,
        u.user_email
      FROM verification_requests vr
      JOIN merchant_profiles m ON vr.verification_merchant_id = m.merchant_id
      JOIN users u ON m.merchant_user_id = u.user_id
      WHERE vr.verification_status = $1
      ORDER BY vr.verification_submitted_date ASC
      LIMIT $2 OFFSET $3
    `, [status, limit, offset]);

    const countResult = await pool.query(
      'SELECT COUNT(*) as total FROM verification_requests WHERE verification_status = $1',
      [status]
    );

    res.json({
      error: false,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].total),
        pages: Math.ceil(countResult.rows[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching verification requests:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to fetch verification requests',
      code: 'VERIFICATION_FETCH_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/admin/verification-requests/{verification_id}/approve:
 *   put:
 *     tags:
 *       - Admin Verification
 *     summary: Approve a merchant verification request
 *     description: Approve a pending merchant verification request. Sets merchant status to verified with credibility score 4.5
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: verification_id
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
 *               verification_comments:
 *                 type: string
 *                 description: Optional approval comments
 *     responses:
 *       200:
 *         description: Verification approved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an admin
 *       404:
 *         description: Verification request not found
 *       500:
 *         description: Internal server error
 */
router.put('/verification-requests/:verification_id/approve', adminOnly, async (req, res) => {
  try {
    const { verification_id } = req.params;
    const { verification_comments } = req.body;

    const vrResult = await pool.query(
      'SELECT * FROM verification_requests WHERE verification_id = $1',
      [verification_id]
    );

    if (vrResult.rows.length === 0) {
      return res.status(404).json({
        error: true,
        message: 'Verification request not found',
        code: 'REQUEST_NOT_FOUND'
      });
    }

    const vr = vrResult.rows[0];

    await pool.query(
      `UPDATE verification_requests 
       SET verification_status = $1, 
           verification_reviewed_date = NOW(),
           verification_reviewed_by_admin_id = $2,
           verification_comments = $3
       WHERE verification_id = $4`,
      ['approved', getAdminId(req), verification_comments || null, verification_id]
    );

    await pool.query(
      `UPDATE merchant_profiles 
       SET merchant_verification_status = $1,
           merchant_verification_date = NOW(),
           merchant_credibility_score = CASE 
             WHEN merchant_credibility_score = 0 THEN 4.5 
             ELSE merchant_credibility_score 
           END
       WHERE merchant_id = $2`,
      ['verified', vr.verification_merchant_id]
    );

    await auditService.logAction(
      getAdminId(req),
      'APPROVE_VERIFICATION',
      'verification_requests',
      parseInt(verification_id),
      { merchant_id: vr.verification_merchant_id, comments: verification_comments },
      null,
      null,
      getClientIp(req),
      req.get('user-agent')
    );

    res.json({
      error: false,
      message: 'Verification approved successfully',
      data: { verification_id, status: 'approved' }
    });
  } catch (error) {
    console.error('Error approving verification:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to approve verification',
      code: 'APPROVAL_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/admin/verification-requests/{verification_id}/reject:
 *   put:
 *     tags:
 *       - Admin Verification
 *     summary: Reject a merchant verification request
 *     description: Reject a pending merchant verification request with required reason
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: verification_id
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
 *               verification_comments:
 *                 type: string
 *                 description: Required reason for rejection
 *             required:
 *               - verification_comments
 *     responses:
 *       200:
 *         description: Verification rejected successfully
 *       400:
 *         description: Missing required comments field
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an admin
 *       404:
 *         description: Verification request not found
 *       500:
 *         description: Internal server error
 */
router.put('/verification-requests/:verification_id/reject', adminOnly, async (req, res) => {
  try {
    const { verification_id } = req.params;
    const { verification_comments } = req.body;

    if (!verification_comments) {
      return res.status(400).json({
        error: true,
        message: 'Rejection reason (comments) is required',
        code: 'MISSING_REASON'
      });
    }

    const vrResult = await pool.query(
      'SELECT * FROM verification_requests WHERE verification_id = $1',
      [verification_id]
    );

    if (vrResult.rows.length === 0) {
      return res.status(404).json({
        error: true,
        message: 'Verification request not found',
        code: 'REQUEST_NOT_FOUND'
      });
    }

    const vr = vrResult.rows[0];

    await pool.query(
      `UPDATE verification_requests 
       SET verification_status = $1,
           verification_reviewed_date = NOW(),
           verification_reviewed_by_admin_id = $2,
           verification_comments = $3
       WHERE verification_id = $4`,
      ['rejected', getAdminId(req), verification_comments, verification_id]
    );

    await pool.query(
      `UPDATE merchant_profiles 
       SET merchant_verification_status = $1,
           merchant_rejection_reason = $2
       WHERE merchant_id = $3`,
      ['rejected', verification_comments, vr.verification_merchant_id]
    );

    await auditService.logAction(
      getAdminId(req),
      'REJECT_VERIFICATION',
      'verification_requests',
      parseInt(verification_id),
      { merchant_id: vr.verification_merchant_id, reason: verification_comments },
      null,
      null,
      getClientIp(req),
      req.get('user-agent')
    );

    res.json({
      error: true,
      message: 'Verification rejected successfully',
      data: { verification_id, status: 'rejected' }
    });
  } catch (error) {
    console.error('Error rejecting verification:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to reject verification',
      code: 'REJECTION_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/admin/login-activity:
 *   get:
 *     tags:
 *       - Admin Login Activity
 *     summary: View login activity and patterns
 *     description: Retrieve user login logs with filtering by user, status, and date
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: user_id
 *         schema:
 *           type: integer
 *         description: Filter by specific user ID
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [success, failed]
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *     responses:
 *       200:
 *         description: Login activity list
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an admin
 *       500:
 *         description: Internal server error
 */
router.get('/login-activity', adminOnly, async (req, res) => {
  try {
    const { user_id, status, date, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        ll.*,
        u.user_email,
        u.user_name,
        u.user_role
      FROM login_logs ll
      JOIN users u ON ll.login_user_id = u.user_id
      WHERE 1=1
    `;
    const values = [];
    let paramCount = 1;

    if (user_id) {
      query += ` AND ll.login_user_id = $${paramCount}`;
      values.push(user_id);
      paramCount++;
    }

    if (status) {
      query += ` AND ll.login_status = $${paramCount}`;
      values.push(status);
      paramCount++;
    }

    if (date) {
      query += ` AND DATE(ll.login_timestamp) = $${paramCount}`;
      values.push(date);
      paramCount++;
    }

    query += ` ORDER BY ll.login_timestamp DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);

    const countResult = await pool.query(
      'SELECT COUNT(*) as total FROM login_logs WHERE 1=1'
    );

    res.json({
      error: false,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].total),
        pages: Math.ceil(countResult.rows[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching login activity:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to fetch login activity',
      code: 'LOGIN_ACTIVITY_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/admin/fraud-alerts:
 *   get:
 *     tags:
 *       - Admin Fraud Management
 *     summary: List flagged merchants with fraud scores
 *     description: Retrieve merchants flagged by fraud detection system with filtering
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [none, warning, suspended, reviewed]
 *       - in: query
 *         name: min_score
 *         schema:
 *           type: integer
 *           default: 0
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Fraud alerts list
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an admin
 *       500:
 *         description: Internal server error
 */
router.get('/fraud-alerts', adminOnly, async (req, res) => {
  try {
    const { status, min_score = 0, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        ff.*,
        m.merchant_business_name,
        m.merchant_credibility_score,
        u.user_email,
        u.user_name
      FROM fraud_flags ff
      JOIN merchant_profiles m ON ff.fraud_merchant_id = m.merchant_id
      JOIN users u ON m.merchant_user_id = u.user_id
      WHERE ff.fraud_score >= $1
    `;
    const values = [min_score];
    let paramCount = 2;

    if (status) {
      query += ` AND ff.fraud_action_taken = $${paramCount}`;
      values.push(status);
      paramCount++;
    }

    query += ` ORDER BY ff.fraud_score DESC, ff.fraud_detection_date DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);

    const countQuery = `
      SELECT COUNT(*) as total FROM fraud_flags 
      WHERE fraud_score >= $1
      ${status ? `AND fraud_action_taken = $2` : ''}
    `;
    const countValues = [min_score];
    if (status) countValues.push(status);

    const countResult = await pool.query(countQuery, countValues);

    res.json({
      error: false,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].total),
        pages: Math.ceil(countResult.rows[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching fraud alerts:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to fetch fraud alerts',
      code: 'FRAUD_ALERT_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/admin/merchants/{merchant_id}/flag:
 *   put:
 *     tags:
 *       - Admin Fraud Management
 *     summary: Take action on a flagged merchant
 *     description: Update the action taken on a fraud flag (warn, suspend, review, or clear)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: merchant_id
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
 *               action:
 *                 type: string
 *                 enum: [warning, suspended, reviewed, none]
 *               comment:
 *                 type: string
 *             required:
 *               - action
 *     responses:
 *       200:
 *         description: Action taken successfully
 *       400:
 *         description: Invalid action
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an admin
 *       404:
 *         description: Merchant or fraud flag not found
 *       500:
 *         description: Internal server error
 */
router.put('/merchants/:merchant_id/flag', adminOnly, async (req, res) => {
  try {
    const { merchant_id } = req.params;
    const { action, comment } = req.body;

    const validActions = ['warning', 'suspended', 'reviewed', 'none'];
    if (!validActions.includes(action)) {
      return res.status(400).json({
        error: true,
        message: 'Invalid action. Must be: warning, suspended, reviewed, or none',
        code: 'INVALID_ACTION'
      });
    }

    const merchantResult = await pool.query(
      'SELECT * FROM merchant_profiles WHERE merchant_id = $1',
      [merchant_id]
    );

    if (merchantResult.rows.length === 0) {
      return res.status(404).json({
        error: true,
        message: 'Merchant not found',
        code: 'MERCHANT_NOT_FOUND'
      });
    }

    const merchant = merchantResult.rows[0];

    const fraudResult = await pool.query(
      'SELECT * FROM fraud_flags WHERE fraud_merchant_id = $1 ORDER BY fraud_detection_date DESC LIMIT 1',
      [merchant_id]
    );

    if (fraudResult.rows.length === 0) {
      return res.status(404).json({
        error: true,
        message: 'No fraud flags found for this merchant',
        code: 'NO_FRAUD_FLAG'
      });
    }

    const fraudFlag = fraudResult.rows[0];
    const oldAction = fraudFlag.fraud_action_taken;

    await pool.query(
      `UPDATE fraud_flags 
       SET fraud_action_taken = $1,
           fraud_reviewed_by_admin_id = $2,
           fraud_resolution_notes = $3,
           fraud_is_resolved = CASE WHEN $1 IN ('warning', 'reviewed', 'none') THEN TRUE ELSE FALSE END,
           fraud_resolution_date = CASE WHEN $1 IN ('warning', 'reviewed', 'none') THEN NOW() ELSE NULL END
       WHERE fraud_id = $4`,
      [action, getAdminId(req), comment || null, fraudFlag.fraud_id]
    );

    if (action === 'suspended') {
      await pool.query(
        `UPDATE merchant_profiles 
         SET merchant_verification_status = $1,
             merchant_suspension_reason = $2,
             merchant_last_admin_action = NOW()
         WHERE merchant_id = $3`,
        ['suspended', comment || 'Fraud investigation', merchant_id]
      );
    } else if (action === 'warning' || action === 'reviewed') {
      await pool.query(
        `UPDATE merchant_profiles 
         SET merchant_last_admin_action = NOW(),
             merchant_admin_notes = $1
         WHERE merchant_id = $2`,
        [comment || null, merchant_id]
      );
    }

    await auditService.logAction(
      getAdminId(req),
      'FLAG_MERCHANT',
      'fraud_flags',
      fraudFlag.fraud_id,
      { merchant_id, action, comment },
      { fraud_action_taken: oldAction },
      { fraud_action_taken: action },
      getClientIp(req),
      req.get('user-agent')
    );

    res.json({
      error: false,
      message: `Merchant flagged with action: ${action}`,
      data: { merchant_id, action, comment }
    });
  } catch (error) {
    console.error('Error flagging merchant:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to flag merchant',
      code: 'FLAG_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/admin/market-stats:
 *   get:
 *     tags:
 *       - Admin Market Intelligence
 *     summary: Get comprehensive market statistics
 *     description: Retrieve aggregated market data including product counts by category, average prices, and merchant distribution
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Market statistics retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an admin
 *       500:
 *         description: Internal server error
 */
router.get('/market-stats', adminOnly, async (req, res) => {
  try {
    const stats = await reportingService.getMarketStatistics();

    res.json({
      error: false,
      data: stats
    });
  } catch (error) {
    console.error('Error fetching market stats:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to fetch market statistics',
      code: 'MARKET_STATS_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/admin/analytics/trends:
 *   get:
 *     tags:
 *       - Admin Analytics
 *     summary: Get system trends and metrics
 *     description: Retrieve trend data for merchant growth, fraud patterns, price movements, consumer behavior, and system growth
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [merchant, fraud, price, consumer, growth]
 *         required: true
 *         description: Type of trend to retrieve
 *       - in: query
 *         name: days
 *         schema:
 *           type: integer
 *           default: 30
 *         description: Number of days to analyze
 *     responses:
 *       200:
 *         description: Trend data retrieved successfully
 *       400:
 *         description: Invalid trend type
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an admin
 *       500:
 *         description: Internal server error
 */
router.get('/analytics/trends', adminOnly, async (req, res) => {
  try {
    const { type, days = 30 } = req.query;

    let data;
    switch (type) {
      case 'merchant':
        data = await analyticsService.getMerchantTrends(days);
        break;
      case 'fraud':
        data = await analyticsService.getFraudDetectionTrends(days);
        break;
      case 'price':
        data = await analyticsService.getPriceTrendsByCategory(days);
        break;
      case 'consumer':
        data = await analyticsService.getConsumerShoppingBehavior(days);
        break;
      case 'growth':
        data = await analyticsService.getGrowthMetrics();
        break;
      default:
        return res.status(400).json({
          error: true,
          message: 'Invalid trend type',
          code: 'INVALID_TYPE'
        });
    }

    res.json({
      error: false,
      type,
      days: parseInt(days),
      data
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to fetch analytics',
      code: 'ANALYTICS_ERROR'
    });
  }
});

/**
 * @swagger
 * /api/admin/audit-logs:
 *   get:
 *     tags:
 *       - Admin Audit Logs
 *     summary: View admin action audit logs
 *     description: Retrieve comprehensive audit logs of all admin actions for security and compliance purposes
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: admin_id
 *         schema:
 *           type: integer
 *         description: Filter logs by specific admin user ID
 *       - in: query
 *         name: action
 *         schema:
 *           type: string
 *         description: Filter by action type (e.g., APPROVE_VERIFICATION, FLAG_MERCHANT)
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [success, failed]
 *         description: Filter by action status
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *     responses:
 *       200:
 *         description: Audit logs retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Not an admin
 *       500:
 *         description: Internal server error
 */
router.get('/audit-logs', adminOnly, async (req, res) => {
  try {
    const { admin_id, action, status, page = 1, limit = 50 } = req.query;

    const filters = {};
    if (admin_id) filters.adminId = admin_id;
    if (action) filters.action = action;
    if (status) filters.status = status;

    const result = await auditService.getAllAuditLogs(
      filters,
      parseInt(limit),
      (parseInt(page) - 1) * parseInt(limit)
    );

    res.json({
      error: false,
      data: result.logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: result.total,
        pages: Math.ceil(result.total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    res.status(500).json({
      error: true,
      message: 'Failed to fetch audit logs',
      code: 'AUDIT_LOG_ERROR'
    });
  }
});

module.exports = router;