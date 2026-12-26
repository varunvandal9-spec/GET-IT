const db = require('../config/db');

// Security Headers (Helmet-equivalent without extra dependency)
function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

// Persistent SQLite-backed rate limiter
function createRateLimiter({ keyPrefix, windowMs, max, keyGenerator, message }) {
  return (req, res, next) => {
    try {
      const now = Date.now();
      const rawKey = keyGenerator ? keyGenerator(req) : req.ip || 'unknown';
      const key = `${keyPrefix}:${rawKey}`;

      // Opportunistic cleanup of expired buckets (~2% of requests)
      if (Math.random() < 0.02) {
        db.prepare('DELETE FROM rate_limits WHERE expires_at < ?').run(now);
      }

      const row = db.prepare('SELECT count, window_start, expires_at FROM rate_limits WHERE key = ?').get(key);

      if (!row || row.expires_at <= now) {
        db.prepare(`
          INSERT OR REPLACE INTO rate_limits (key, count, window_start, expires_at)
          VALUES (?, 1, ?, ?)
        `).run(key, now, now + windowMs);
        res.setHeader('X-RateLimit-Limit', String(max));
        res.setHeader('X-RateLimit-Remaining', String(max - 1));
        return next();
      }

      if (row.count >= max) {
        const retryAfterSec = Math.max(1, Math.ceil((row.expires_at - now) / 1000));
        res.setHeader('Retry-After', String(retryAfterSec));
        res.setHeader('X-RateLimit-Limit', String(max));
        res.setHeader('X-RateLimit-Remaining', '0');
        return res.status(429).json({
          success: false,
          code: 'RATE_LIMITED',
          retryAfter: retryAfterSec,
          message: message || `Too many requests. Please try again in ${retryAfterSec} seconds.`
        });
      }

      db.prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?').run(key);
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - row.count - 1)));
      next();
    } catch (err) {
      next(err);
    }
  };
}

// Strict Indian (+91) phone number normalization
function normalizeIndianPhone(input) {
  if (!input || typeof input !== 'string') return null;
  const digits = input.replace(/[^\d]/g, '');
  let local = null;
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    local = digits;
  } else if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) {
    local = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0') && /^[6-9]/.test(digits.slice(1))) {
    local = digits.slice(1);
  }
  return local ? `+91${local}` : null;
}

function normalizeEmail(input) {
  if (!input || typeof input !== 'string') return null;
  const cleaned = input.trim().toLowerCase();
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return re.test(cleaned) ? cleaned : null;
}

module.exports = {
  securityHeaders,
  createRateLimiter,
  normalizeIndianPhone,
  normalizeEmail
};
