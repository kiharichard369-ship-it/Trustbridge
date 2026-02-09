const { verifyTokenUtil, extractTokenFromHeader } = require('../utils/authUtils');

/**
 * Middleware to verify JWT token from Authorization header
 * Attaches decoded user data to request object
 */
const verifyJWTMiddleware = (req, res, next) => {
  try {
    // Extract token from Authorization header (Bearer token)
    const authHeader = req.headers.authorization;
    console.log('🔍 [AUTH] Auth header:', authHeader ? authHeader.substring(0, 30) + '...' : 'MISSING');
    
    const token = extractTokenFromHeader(authHeader);
    console.log('🔍 [AUTH] Extracted token:', token ? token.substring(0, 30) + '...' : 'FAILED TO EXTRACT');

    if (!token) {
      console.log('❌ [AUTH] No token provided');
      return res.status(401).json({
        error: true,
        message: 'Authorization token required',
        code: 'AUTH_TOKEN_MISSING'
      });
    }

    // Verify token using the utility function
    console.log('🔍 [AUTH] Attempting to verify token...');
    const decoded = verifyTokenUtil(token);
    console.log('✅ [AUTH] Token verified successfully:', {
      user_id: decoded.user_id,
      user_email: decoded.user_email,
      user_role: decoded.user_role
    });

    // Attach user data to request object
    req.user = {
      user_id: decoded.user_id,
      user_email: decoded.user_email,
      user_role: decoded.user_role
    };

    next();
  } catch (error) {
    console.error('❌ [AUTH] Token verification failed:');
    console.error('   Error message:', error.message);
    console.error('   Error name:', error.name);

    if (error.message === 'Token expired, please login again') {
      return res.status(401).json({
        error: true,
        message: 'Token expired, please login again',
        code: 'TOKEN_EXPIRED'
      });
    } else if (error.message === 'Invalid token') {
      return res.status(401).json({
        error: true,
        message: 'Invalid token',
        code: 'INVALID_TOKEN'
      });
    } else {
      console.error('❌ [AUTH] Unknown error type, returning AUTH_FAILED');
      return res.status(401).json({
        error: true,
        message: 'Authentication failed',
        code: 'AUTH_FAILED'
      });
    }
  }
};

/**
 * Middleware to check if user has required role(s)
 * @param {Array<String>} allowedRoles - Array of allowed user roles
 * @returns {Function} Express middleware
 */
const authorizeMiddleware = (allowedRoles = []) => {
  return (req, res, next) => {
    console.log('🔍 [AUTHZ] Checking authorization...');
    console.log('   User role:', req.user?.user_role);
    console.log('   Required roles:', allowedRoles);

    // Verify user is attached to request (should be from verifyJWTMiddleware)
    if (!req.user) {
      console.log('❌ [AUTHZ] User not authenticated');
      return res.status(401).json({
        error: true,
        message: 'User not authenticated',
        code: 'NOT_AUTHENTICATED'
      });
    }

    // Check if user role is in allowed roles
    if (!allowedRoles.includes(req.user.user_role)) {
      console.log('❌ [AUTHZ] User role not in allowed roles');
      return res.status(403).json({
        error: true,
        message: 'Access denied. Insufficient permissions.',
        code: 'INSUFFICIENT_PERMISSIONS',
        userRole: req.user.user_role,
        requiredRoles: allowedRoles
      });
    }

    console.log('✅ [AUTHZ] Authorization check passed');
    next();
  };
};

/**
 * Combined middleware: verify JWT AND check authorization
 * @param {Array<String>} requiredRoles - Array of allowed roles
 * @returns {Array} Array of middleware functions
 */
const authenticate = (requiredRoles = []) => {
  return [
    verifyJWTMiddleware,
    authorizeMiddleware(requiredRoles)
  ];
};

module.exports = {
  verifyJWTMiddleware,
  authorizeMiddleware,
  authenticate
};