const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('./db');
const { getJwtSecret } = require('./env');

function generateSessionToken(user, meta = {}) {
  const jti = crypto.randomUUID();
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  const token = jwt.sign(
    {
      id: user.id,
      jti,
      role: user.role
    },
    getJwtSecret(),
    { expiresIn }
  );

  const decoded = jwt.decode(token);
  const expiresAt = new Date(decoded.exp * 1000).toISOString();

  db.prepare(`
    INSERT INTO auth_sessions (jti, user_id, ip_address, user_agent, expires_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(jti, user.id, meta.ip || null, (meta.userAgent || '').slice(0, 255), expiresAt);

  return { token, jti, expiresAt };
}

function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

function revokeSession(jti) {
  if (!jti) return;
  db.prepare(`UPDATE auth_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE jti = ?`).run(jti);
}

function revokeAllUserSessions(userId) {
  db.prepare(`UPDATE auth_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = ? AND revoked_at IS NULL`).run(userId);
}

function isSessionActive(jti, userId) {
  if (!jti) return false;
  const row = db.prepare(`
    SELECT jti, revoked_at, expires_at FROM auth_sessions WHERE jti = ? AND user_id = ?
  `).get(jti, userId);
  if (!row || row.revoked_at) return false;
  return new Date(row.expires_at).getTime() > Date.now();
}

function setAuthCookie(res, token, expiresAt) {
  const maxAge = Math.max(0, new Date(expiresAt).getTime() - Date.now());
  res.cookie('getit_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge,
    path: '/'
  });
}

function clearAuthCookie(res) {
  res.clearCookie('getit_session', { path: '/' });
}

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const parts = cookieHeader.split(';');
    for (const p of parts) {
      const [k, ...v] = p.trim().split('=');
      if (k === 'getit_session') {
        return decodeURIComponent(v.join('='));
      }
    }
  }
  return null;
}

module.exports = {
  generateSessionToken,
  generateToken: (user) => generateSessionToken(user).token,
  verifyToken,
  revokeSession,
  revokeAllUserSessions,
  isSessionActive,
  setAuthCookie,
  clearAuthCookie,
  extractToken
};
