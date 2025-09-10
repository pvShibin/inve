const jwt = require('jsonwebtoken');
const { query } = require('../database/connection');
const config = require('../config');

/**
 * @swagger
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 */

/**
 * Middleware to authenticate JWT tokens and load user with role
 */
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      error: 'Access token required',
      timestamp: new Date().toISOString()
    });
  }

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    
    // Get user with role information
    const result = await query(
      `SELECT u.id, u.username, u.email, u.first_name, u.last_name, u.is_active,
              r.name as role_name, r.permissions
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.id = $1 AND u.is_active = true`,
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: 'User not found or inactive',
        timestamp: new Date().toISOString()
      });
    }

    const user = result.rows[0];
    req.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      is_active: user.is_active,
      role: user.role_name,
      permissions: user.permissions
    };

    next();
  } catch (err) {
    return res.status(403).json({
      error: 'Invalid or expired token',
      timestamp: new Date().toISOString()
    });
  }
};

/**
 * Middleware to check if user has admin role
 */
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      error: 'Admin access required',
      timestamp: new Date().toISOString()
    });
  }
  next();
};

/**
 * Middleware to check if user has staff or admin role
 */
const requireStaff = (req, res, next) => {
  if (!['admin', 'user'].includes(req.user.role)) {
    return res.status(403).json({
      error: 'Staff or admin access required',
      timestamp: new Date().toISOString()
    });
  }
  next();
};

/**
 * Middleware to check if user can perform delete operations
 */
const requireDeletePermission = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      error: 'Admin access required for delete operations',
      timestamp: new Date().toISOString()
    });
  }
  next();
};

/**
 * Middleware to check if user can access their own data or is admin
 */
const requireOwnershipOrAdmin = (req, res, next) => {
  const userId = req.params.userId || req.params.id;
  
  if (req.user.role === 'admin' || req.user.id === userId) {
    return next();
  }

  return res.status(403).json({
    error: 'Access denied - you can only access your own data',
    timestamp: new Date().toISOString()
  });
};

/**
 * Middleware to check specific permissions
 */
const requirePermission = (resource, action) => {
  return (req, res, next) => {
    const permissions = req.user.permissions;
    
    if (req.user.role === 'admin') {
      return next(); // Admin has all permissions
    }

    if (permissions && permissions[resource] && permissions[resource][action]) {
      return next();
    }

    return res.status(403).json({
      error: `Permission denied: ${action} on ${resource}`,
      timestamp: new Date().toISOString()
    });
  };
};

module.exports = {
  authenticateToken,
  requireAdmin,
  requireStaff,
  requireDeletePermission,
  requireOwnershipOrAdmin,
  requirePermission
};
