const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

/**
 * Generate JWT token for authenticated user
 * @param {Object} payload - User data to encode (user_id, user_email, user_role)
 * @returns {String} JWT token
 */
function generateToken(payload) {
  const secret = process.env.JWT_SECRET || 'your_temporary_jwt_secret_key_change_this_in_production_12345';
  const expiresIn = process.env.JWT_EXPIRY || '24h';

  try {
    const token = jwt.sign(payload, secret, { expiresIn });
    return token;
  } catch (error) {
    console.error('Error generating token:', error.message);
    throw new Error('Token generation failed');
  }
}

/**
 * Verify JWT token and extract payload
 * @param {String} token - JWT token to verify
 * @returns {Object} Decoded token payload
 */
function verifyTokenUtil(token) {
  const secret = process.env.JWT_SECRET || 'your_temporary_jwt_secret_key_change_this_in_production_12345';

  try {
    const decoded = jwt.verify(token, secret);
    return decoded;
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new Error('Token expired, please login again');
    } else if (error.name === 'JsonWebTokenError') {
      throw new Error('Invalid token');
    } else {
      throw error;
    }
  }
}

/**
 * Middleware: Verify JWT token from Authorization header
 */
function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return res.status(401).json({
        error: true,
        message: 'Unauthorized: No token provided',
        code: 'NO_TOKEN'
      });
    }

    const decoded = verifyTokenUtil(token);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      error: true,
      message: error.message || 'Invalid token',
      code: 'INVALID_TOKEN'
    });
  }
}

/**
 * Middleware: Authorize user based on required roles
 * @param {Array<String>} requiredRoles - Array of roles that are allowed
 * @returns {Function} Express middleware function
 */
function authorize(requiredRoles = []) {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          error: true,
          message: 'Unauthorized: User not authenticated',
          code: 'NOT_AUTHENTICATED'
        });
      }

      if (!requiredRoles.includes(req.user.user_role)) {
        return res.status(403).json({
          error: true,
          message: `Forbidden: Required roles are ${requiredRoles.join(', ')}`,
          code: 'INSUFFICIENT_PERMISSIONS'
        });
      }

      next();
    } catch (error) {
      console.error('Authorization error:', error);
      res.status(500).json({
        error: true,
        message: 'Authorization check failed',
        code: 'AUTH_ERROR'
      });
    }
  };
}

/**
 * Hash password using bcrypt
 * @param {String} password - Plain text password
 * @returns {Promise<String>} Hashed password
 */
async function hashPassword(password) {
  try {
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    return hashedPassword;
  } catch (error) {
    console.error('Error hashing password:', error.message);
    throw new Error('Password hashing failed');
  }
}

/**
 * Compare plain text password with hashed password
 * @param {String} plainPassword - Plain text password from user
 * @param {String} hashedPassword - Hashed password from database
 * @returns {Promise<Boolean>} True if passwords match, false otherwise
 */
async function comparePasswords(plainPassword, hashedPassword) {
  try {
    const isMatch = await bcrypt.compare(plainPassword, hashedPassword);
    return isMatch;
  } catch (error) {
    console.error('Error comparing passwords:', error.message);
    throw new Error('Password comparison failed');
  }
}

/**
 * Refresh JWT token (extend expiry)
 * @param {String} oldToken - Existing JWT token
 * @returns {String} New JWT token with extended expiry
 */
function refreshToken(oldToken) {
  try {
    const decoded = verifyTokenUtil(oldToken);
    delete decoded.iat;
    delete decoded.exp;
    
    const newToken = generateToken(decoded);
    return newToken;
  } catch (error) {
    throw new Error('Token refresh failed: ' + error.message);
  }
}

/**
 * Extract token from Authorization header
 * @param {String} authHeader - Authorization header value
 * @returns {String|null} Token if found, null otherwise
 */
function extractTokenFromHeader(authHeader) {
  if (!authHeader) return null;
  
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') return null;
  
  return parts[1];
}

/**
 * Validate email format
 * @param {String} email - Email to validate
 * @returns {Boolean} True if valid email format
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate password strength
 * @param {String} password - Password to validate
 * @returns {Object} { isValid, strength, message }
 */
function validatePasswordStrength(password) {
  const result = {
    isValid: false,
    strength: 'weak',
    message: ''
  };

  if (password.length < 8) {
    result.message = 'Password must be at least 8 characters long';
    return result;
  }

  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

  const strengthCount = [hasUppercase, hasLowercase, hasNumbers, hasSpecialChar].filter(Boolean).length;

  if (password.length >= 12 && strengthCount >= 3) {
    result.strength = 'strong';
    result.isValid = true;
  } else if (password.length >= 10 && strengthCount >= 2) {
    result.strength = 'medium';
    result.isValid = true;
  } else if (password.length >= 8 && strengthCount >= 1) {
    result.strength = 'weak';
    result.isValid = true;
  } else {
    result.message = 'Password must contain at least one uppercase letter, one lowercase letter, and one number';
  }

  return result;
}

module.exports = {
  generateToken,
  verifyToken,
  verifyTokenUtil,
  authorize,
  hashPassword,
  comparePasswords,
  refreshToken,
  extractTokenFromHeader,
  isValidEmail,
  validatePasswordStrength
};