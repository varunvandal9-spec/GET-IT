const { verifyToken, isSessionActive, extractToken } = require('../config/jwt');
const db = require('../config/db');

function loadActiveUser(decoded) {
  if (!decoded || !decoded.id) return null;
  if (!isSessionActive(decoded.jti, decoded.id)) {
    return null;
  }
  const user = db.prepare(`
    SELECT id, name, email, phone, role, status, avatar, email_verified, phone_verified, firebase_uid, created_at
    FROM users
    WHERE id = ?
  `).get(decoded.id);
  if (!user || user.status !== 'active') return null;
  return user;
}

function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in to continue.'
      });
    }

    const decoded = verifyToken(token);
    const user = loadActiveUser(decoded);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Your session has expired or been logged out. Please sign in again.'
      });
    }

    req.user = user;
    req.sessionJti = decoded.jti;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token. Please log in again.'
    });
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access forbidden: You do not have permission to access this resource.'
      });
    }

    next();
  };
}

function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (token) {
      const decoded = verifyToken(token);
      const user = loadActiveUser(decoded);
      if (user) {
        req.user = user;
        req.sessionJti = decoded.jti;
      }
    }
  } catch (err) {
    // Ignore invalid tokens for optional auth routes
  }
  next();
}

module.exports = {
  authenticate,
  authorize,
  optionalAuth
};
