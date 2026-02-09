const pool = require('../config/database');

/**
 * Log login attempt to database
 * @param {Number} userId - ID of user attempting to login
 * @param {String} ipAddress - IP address of login attempt
 * @param {String} status - Status of login ('success' or 'failed')
 * @param {String} failureReason - Reason for failed login (optional)
 * @returns {Promise<Object>} Inserted login log record
 */
async function logLoginActivity(userId, ipAddress, status, failureReason = null) {
  try {
    const query = `
      INSERT INTO login_logs 
      (login_user_id, login_ip_address, login_status, login_failure_reason)
      VALUES ($1, $2, $3, $4)
      RETURNING login_id, login_user_id, login_timestamp, login_ip_address, login_status
    `;

    const values = [userId, ipAddress, status, failureReason];
    const result = await pool.query(query, values);

    console.log(`✓ Login logged: user_id=${userId}, status=${status}, ip=${ipAddress}`);
    return result.rows[0];
  } catch (error) {
    console.error('Error logging login activity:', error.message);
    // Don't throw - logging failure shouldn't prevent login
    return null;
  }
}

/**
 * Get login history for a specific user
 * @param {Number} userId - ID of user
 * @param {Number} limit - Number of records to return (default 50)
 * @returns {Promise<Array>} Array of login log records
 */
async function getUserLoginHistory(userId, limit = 50) {
  try {
    const query = `
      SELECT 
        login_id, 
        login_timestamp, 
        login_ip_address, 
        login_status, 
        login_failure_reason
      FROM login_logs
      WHERE login_user_id = $1
      ORDER BY login_timestamp DESC
      LIMIT $2
    `;

    const result = await pool.query(query, [userId, limit]);
    return result.rows;
  } catch (error) {
    console.error('Error fetching login history:', error.message);
    throw error;
  }
}

/**
 * Get failed login attempts for a user in last N hours
 * @param {Number} userId - ID of user
 * @param {Number} hours - Number of hours to check (default 1)
 * @returns {Promise<Array>} Array of failed login attempts
 */
async function getFailedLoginAttempts(userId, hours = 1) {
  try {
    const query = `
      SELECT COUNT(*) as attempt_count
      FROM login_logs
      WHERE login_user_id = $1
        AND login_status = 'failed'
        AND login_timestamp > NOW() - INTERVAL '${hours} hours'
    `;

    const result = await pool.query(query, [userId]);
    return result.rows[0].attempt_count;
  } catch (error) {
    console.error('Error counting failed login attempts:', error.message);
    throw error;
  }
}

/**
 * Get IP address from request
 * @param {Object} req - Express request object
 * @returns {String} IP address
 */
function getClientIpAddress(req) {
  // Check for IP from various headers (in order of preference)
  return (
    req.headers['x-forwarded-for']?.split(',')[0].trim() ||
    req.headers['x-real-ip'] ||
    req.connection.remoteAddress ||
    req.socket.remoteAddress ||
    req.connection.socket?.remoteAddress ||
    'unknown'
  );
}

/**
 * Check if IP address is suspicious
 * @param {String} ipAddress - IP address to check
 * @param {Number} failedAttemppts - Number of failed attempts from this IP
 * @returns {Boolean} True if suspicious
 */
function isSuspiciousIpAddress(ipAddress, failedAttemppts = 0) {
  // Flag as suspicious if more than 5 failed attempts from same IP in last hour
  return failedAttemppts > 5;
}

module.exports = {
  logLoginActivity,
  getUserLoginHistory,
  getFailedLoginAttempts,
  getClientIpAddress,
  isSuspiciousIpAddress
};


// ========================================
// USAGE EXAMPLES
// ========================================

/**
 * Example 1: Using auth utilities in route handler
 */
/*
const { generateToken, hashPassword, comparePasswords, isValidEmail } = require('../utils/authUtils');
const { logLoginActivity, getClientIpAddress } = require('../utils/loggingUtils');

// In register route:
async function registerUser(req, res) {
  const { user_email, user_password, user_name, user_role } = req.body;

  // Validate email
  if (!isValidEmail(user_email)) {
    return res.status(400).json({ error: true, message: 'Invalid email format' });
  }

  // Hash password
  const hashedPassword = await hashPassword(user_password);

  // Store user in database with hashed password
  // ...
}

// In login route:
async function loginUser(req, res) {
  const { user_email, user_password } = req.body;
  const ipAddress = getClientIpAddress(req);

  // Find user in database
  // Compare passwords using comparePasswords()
  // If success: generateToken() and logLoginActivity() with status='success'
  // If fail: logLoginActivity() with status='failed'
}
*/

/**
 * Example 2: Using middleware in routes
 */
/*
const { authenticate } = require('../middleware/authMiddleware');

// Route that requires authentication
router.get('/api/user/profile', authenticate(), (req, res) => {
  // req.user is now available with user_id, user_email, user_role
  res.json(req.user);
});

// Route that requires specific role
router.get('/api/admin/users', authenticate(['admin']), (req, res) => {
  // Only admins can access this
});

// Route that requires one of multiple roles
router.get('/api/dashboard', authenticate(['consumer', 'merchant', 'admin']), (req, res) => {
  // Any authenticated user can access
});
*/