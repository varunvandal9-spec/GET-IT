const bcrypt = require('bcryptjs');
const db = require('../config/db');
const {
  generateSessionToken,
  revokeSession,
  revokeAllUserSessions,
  setAuthCookie,
  clearAuthCookie
} = require('../config/jwt');
const { getProviderStatus } = require('../config/env');
const { normalizeIndianPhone, normalizeEmail } = require('../middleware/security');
const { issueAndSendOtp, verifyOtpRecord } = require('../services/otpService');
const { verifyFirebaseIdToken } = require('../services/firebaseService');

const USER_PUBLIC_COLS = 'id, name, email, phone, role, status, avatar, email_verified, phone_verified, firebase_uid, created_at';

function ensureCart(userId) {
  const existing = db.prepare('SELECT id FROM carts WHERE user_id = ?').get(userId);
  if (!existing) {
    db.prepare('INSERT INTO carts (user_id) VALUES (?)').run(userId);
  }
}

function issueAuthResponse(req, res, user, message, statusCode = 200) {
  db.prepare('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?').run(user.id);
  const { token, expiresAt } = generateSessionToken(user, {
    ip: req.ip,
    userAgent: req.headers['user-agent']
  });
  setAuthCookie(res, token, expiresAt);

  const safeUser = db.prepare(`SELECT ${USER_PUBLIC_COLS} FROM users WHERE id = ?`).get(user.id);
  const address = db.prepare('SELECT * FROM addresses WHERE user_id = ? AND is_default = 1').get(user.id) || null;
  const addresses = db.prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC').all(user.id);

  return res.status(statusCode).json({
    success: true,
    message,
    token,
    user: safeUser,
    address,
    addresses
  });
}

// 0. Public Auth/Payment Provider Capability Flags (NEVER exposes secrets)
exports.getProviders = (req, res) => {
  const s = getProviderStatus();
  return res.json({
    success: true,
    providers: {
      smsProvider: s.smsProvider,
      smsConfigured: s.smsConfigured,
      emailProvider: s.emailProvider,
      emailConfigured: s.emailConfigured,
      firebaseConfigured: s.firebaseConfigured,
      firebaseClientConfig: s.firebaseClientConfig,
      razorpayConfigured: s.razorpayConfigured,
      razorpayKeyId: s.razorpayKeyId,
      deliveryFee: s.deliveryFee,
      freeDeliveryThreshold: s.freeDeliveryThreshold,
      otpExpiryMinutes: s.otpExpiryMinutes,
      otpResendCooldownSeconds: s.otpResendCooldownSeconds
    }
  });
};

// 1. Request Real OTP (SMS +91 or Email)
exports.requestOtp = async (req, res, next) => {
  try {
    const { channel, identifier, purpose = 'login' } = req.body;
    if (!['sms', 'email'].includes(channel)) {
      return res.status(400).json({ success: false, message: 'Channel must be "sms" or "email".' });
    }
    if (!['login', 'register', 'reset_password'].includes(purpose)) {
      return res.status(400).json({ success: false, message: 'Invalid OTP purpose.' });
    }

    const target = channel === 'sms' ? normalizeIndianPhone(identifier) : normalizeEmail(identifier);
    if (!target) {
      return res.status(400).json({
        success: false,
        message: channel === 'sms'
          ? 'Please enter a valid 10-digit Indian mobile number (+91).'
          : 'Please enter a valid email address.'
      });
    }

    if (purpose === 'register') {
      const exists = channel === 'sms'
        ? db.prepare('SELECT id FROM users WHERE phone = ?').get(target)
        : db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(target);
      if (exists) {
        return res.status(409).json({
          success: false,
          message: `An account with this ${channel === 'sms' ? 'mobile number' : 'email'} already exists. Please sign in instead.`
        });
      }
    }

    if (purpose === 'reset_password') {
      const user = channel === 'sms'
        ? db.prepare('SELECT id FROM users WHERE phone = ?').get(target)
        : db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(target);
      if (!user) {
        // Avoid user enumeration
        return res.json({
          success: true,
          message: `If an account matches ${target}, a verification code has been sent.`
        });
      }
    }

    const meta = await issueAndSendOtp({ channel, target, purpose, ip: req.ip });

    return res.json({
      success: true,
      message: channel === 'sms'
        ? `OTP sent via SMS to ${target}.`
        : `Verification OTP sent to ${target}.`,
      target,
      channel,
      ...meta
    });
  } catch (error) {
    if (error.retryAfter) {
      return res.status(error.status || 429).json({
        success: false,
        code: error.code,
        retryAfter: error.retryAfter,
        message: error.message
      });
    }
    next(error);
  }
};

// 2. Verify OTP and Sign In / Create Account Atomically
exports.verifyOtp = (req, res, next) => {
  try {
    const { channel, identifier, otp, name, role } = req.body;
    if (!['sms', 'email'].includes(channel)) {
      return res.status(400).json({ success: false, message: 'Channel must be "sms" or "email".' });
    }

    const target = channel === 'sms' ? normalizeIndianPhone(identifier) : normalizeEmail(identifier);
    if (!target) {
      return res.status(400).json({ success: false, message: 'Invalid mobile number or email address.' });
    }

    verifyOtpRecord({ channel, target, purpose: 'login', otp, consume: true });

    let user = channel === 'sms'
      ? db.prepare('SELECT * FROM users WHERE phone = ?').get(target)
      : db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(target);

    let isNew = false;

    if (!user) {
      // Only customers can self-register via OTP
      if (role && role !== 'customer') {
        return res.status(403).json({
          success: false,
          message: 'No authorized account found for this portal.'
        });
      }
      isNew = true;
      const defaultName = (name && name.trim()) || (channel === 'email' ? target.split('@')[0] : `Customer ${target.slice(-4)}`);
      const resInsert = db.prepare(`
        INSERT INTO users (name, email, phone, password_hash, role, status, email_verified, phone_verified)
        VALUES (?, ?, ?, NULL, 'customer', 'active', ?, ?)
      `).run(
        defaultName,
        channel === 'email' ? target : null,
        channel === 'sms' ? target : null,
        channel === 'email' ? 1 : 0,
        channel === 'sms' ? 1 : 0
      );
      user = db.prepare('SELECT * FROM users WHERE id = ?').get(resInsert.lastInsertRowid);
      ensureCart(user.id);
    } else {
      if (user.status !== 'active') {
        return res.status(403).json({
          success: false,
          message: 'Your account has been deactivated. Please contact support.'
        });
      }
      if (role && user.role !== role) {
        return res.status(403).json({
          success: false,
          message: `This account is registered as a ${user.role.replace('_', ' ')}. Please use the matching portal.`
        });
      }
      // Mark identifier verified
      if (channel === 'sms' && !user.phone_verified) {
        db.prepare('UPDATE users SET phone_verified = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(user.id);
      } else if (channel === 'email' && !user.email_verified) {
        db.prepare('UPDATE users SET email_verified = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(user.id);
      }
      ensureCart(user.id);
    }

    return issueAuthResponse(
      req,
      res,
      user,
      isNew ? 'Account created and verified successfully!' : `Welcome back, ${user.name}!`,
      isNew ? 201 : 200
    );
  } catch (error) {
    next(error);
  }
};

// 3. Verify Firebase Auth ID Token (Phone OTP / Email)
exports.verifyFirebase = async (req, res, next) => {
  try {
    const { idToken, name } = req.body;
    const decoded = await verifyFirebaseIdToken(idToken);
    const phone = decoded.phoneNumber ? normalizeIndianPhone(decoded.phoneNumber) || decoded.phoneNumber : null;
    const email = decoded.email ? normalizeEmail(decoded.email) : null;

    if (!phone && !email) {
      return res.status(400).json({ success: false, message: 'Firebase account must include a verified phone number or email.' });
    }

    // Check existing account without creating duplicates
    let user = db.prepare('SELECT * FROM users WHERE firebase_uid = ?').get(decoded.uid);
    if (!user && phone) {
      user = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone);
    }
    if (!user && email) {
      user = db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(email);
    }

    let isNew = false;
    if (!user) {
      isNew = true;
      const defaultName = (name && name.trim()) || decoded.name || (email ? email.split('@')[0] : `Customer ${String(phone).slice(-4)}`);
      const result = db.prepare(`
        INSERT INTO users (name, email, phone, password_hash, role, status, email_verified, phone_verified, firebase_uid)
        VALUES (?, ?, ?, NULL, 'customer', 'active', ?, ?, ?)
      `).run(
        defaultName,
        email,
        phone,
        email && decoded.emailVerified ? 1 : 0,
        phone ? 1 : 0,
        decoded.uid
      );
      user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
      ensureCart(user.id);
    } else {
      if (user.status !== 'active') {
        return res.status(403).json({ success: false, message: 'Your account has been deactivated.' });
      }
      db.prepare(`
        UPDATE users SET
          firebase_uid = COALESCE(firebase_uid, ?),
          phone_verified = CASE WHEN ? IS NOT NULL THEN 1 ELSE phone_verified END,
          email_verified = CASE WHEN ? = 1 THEN 1 ELSE email_verified END,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(decoded.uid, phone, decoded.emailVerified ? 1 : 0, user.id);
      ensureCart(user.id);
    }

    return issueAuthResponse(
      req,
      res,
      user,
      isNew ? 'Account created via Firebase verification!' : `Welcome back, ${user.name}!`,
      isNew ? 201 : 200
    );
  } catch (error) {
    next(error);
  }
};

// 4. Link Secondary Identity (Authenticated User Links Phone or Email via Real OTP)
exports.requestLinkOtp = async (req, res, next) => {
  try {
    const { channel, identifier } = req.body;
    if (!['sms', 'email'].includes(channel)) {
      return res.status(400).json({ success: false, message: 'Channel must be "sms" or "email".' });
    }
    const target = channel === 'sms' ? normalizeIndianPhone(identifier) : normalizeEmail(identifier);
    if (!target) {
      return res.status(400).json({
        success: false,
        message: channel === 'sms' ? 'Enter a valid Indian mobile number (+91).' : 'Enter a valid email address.'
      });
    }

    const existing = channel === 'sms'
      ? db.prepare('SELECT id FROM users WHERE phone = ? AND id != ?').get(target, req.user.id)
      : db.prepare('SELECT id FROM users WHERE LOWER(email) = ? AND id != ?').get(target, req.user.id);

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `This ${channel === 'sms' ? 'mobile number' : 'email'} is already linked to another account.`
      });
    }

    const meta = await issueAndSendOtp({ channel, target, purpose: 'link', userId: req.user.id, ip: req.ip });
    return res.json({ success: true, message: `Verification OTP sent to ${target}.`, target, channel, ...meta });
  } catch (error) {
    next(error);
  }
};

exports.verifyLinkOtp = (req, res, next) => {
  try {
    const { channel, identifier, otp } = req.body;
    if (!['sms', 'email'].includes(channel)) {
      return res.status(400).json({ success: false, message: 'Channel must be "sms" or "email".' });
    }
    const target = channel === 'sms' ? normalizeIndianPhone(identifier) : normalizeEmail(identifier);
    if (!target) {
      return res.status(400).json({ success: false, message: 'Invalid mobile number or email.' });
    }

    const record = verifyOtpRecord({ channel, target, purpose: 'link', otp, consume: true });
    if (record.user_id && record.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'OTP does not belong to this account.' });
    }

    const conflict = channel === 'sms'
      ? db.prepare('SELECT id FROM users WHERE phone = ? AND id != ?').get(target, req.user.id)
      : db.prepare('SELECT id FROM users WHERE LOWER(email) = ? AND id != ?').get(target, req.user.id);
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: `This ${channel === 'sms' ? 'mobile number' : 'email'} is already registered to another account.`
      });
    }

    if (channel === 'sms') {
      db.prepare('UPDATE users SET phone = ?, phone_verified = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(target, req.user.id);
    } else {
      db.prepare('UPDATE users SET email = ?, email_verified = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(target, req.user.id);
    }

    const updatedUser = db.prepare(`SELECT ${USER_PUBLIC_COLS} FROM users WHERE id = ?`).get(req.user.id);
    return res.json({
      success: true,
      message: `${channel === 'sms' ? 'Mobile number' : 'Email address'} verified and linked to your account.`,
      user: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

// 5. Real Password Reset via Verified OTP (NO fake alerts!)
exports.resetPasswordWithOtp = (req, res, next) => {
  try {
    const { channel, identifier, otp, newPassword, confirmPassword } = req.body;
    if (!['sms', 'email'].includes(channel)) {
      return res.status(400).json({ success: false, message: 'Channel must be "sms" or "email".' });
    }
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'New password must be at least 8 characters long.' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    const target = channel === 'sms' ? normalizeIndianPhone(identifier) : normalizeEmail(identifier);
    if (!target) {
      return res.status(400).json({ success: false, message: 'Invalid mobile number or email.' });
    }

    verifyOtpRecord({ channel, target, purpose: 'reset_password', otp, consume: true });

    const user = channel === 'sms'
      ? db.prepare('SELECT id FROM users WHERE phone = ?').get(target)
      : db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(target);

    if (!user) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    const password_hash = bcrypt.hashSync(newPassword, bcrypt.genSaltSync(12));
    db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(password_hash, user.id);
    revokeAllUserSessions(user.id);

    return res.json({
      success: true,
      message: 'Password reset successfully. Please sign in with your new password.'
    });
  } catch (error) {
    next(error);
  }
};

// 6. Standard Registration (Password-based with strong validation)
exports.register = (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      confirmPassword,
      emailOtp,
      house_number,
      street,
      area,
      city,
      state,
      postal_code,
      country = 'India',
      landmark,
      delivery_instructions
    } = req.body;

    const cleanEmail = normalizeEmail(email);
    const cleanPhone = normalizeIndianPhone(phone);

    if (!name || !cleanEmail || !cleanPhone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Full name, valid email address, valid Indian mobile number (+91), and password are required.'
      });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
    }

    if (db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(cleanEmail)) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }
    if (db.prepare('SELECT id FROM users WHERE phone = ?').get(cleanPhone)) {
      return res.status(409).json({ success: false, message: 'An account with this mobile number already exists.' });
    }

    // Verify real Email OTP during registration whenever Email OTP is configured (or when client sends emailOtp)
    const providerStatus = getProviderStatus();
    let emailVerified = 0;
    if (providerStatus.emailConfigured || emailOtp) {
      if (!emailOtp) {
        return res.status(400).json({
          success: false,
          code: 'EMAIL_OTP_REQUIRED',
          message: 'Please verify your email address with the 6-digit OTP sent to your inbox.'
        });
      }
      verifyOtpRecord({ channel: 'email', target: cleanEmail, purpose: 'register', otp: emailOtp, consume: true });
      emailVerified = 1;
    }

    const password_hash = bcrypt.hashSync(password, bcrypt.genSaltSync(12));

    const newUserId = db.transaction(() => {
      const userRes = db.prepare(`
        INSERT INTO users (name, email, phone, password_hash, role, status, email_verified, phone_verified)
        VALUES (?, ?, ?, ?, 'customer', 'active', ?, 0)
      `).run(name.trim(), cleanEmail, cleanPhone, password_hash, emailVerified);

      const userId = userRes.lastInsertRowid;

      if (house_number && city && postal_code) {
        db.prepare(`
          INSERT INTO addresses (
            user_id, house_number, street, area, city, state, postal_code, country, landmark, delivery_instructions, is_default
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
        `).run(
          userId,
          house_number.trim(),
          (street || '').trim(),
          (area || '').trim(),
          city.trim(),
          (state || '').trim(),
          postal_code.trim(),
          country.trim(),
          (landmark || '').trim(),
          (delivery_instructions || '').trim()
        );
      }

      db.prepare('INSERT INTO carts (user_id) VALUES (?)').run(userId);
      return userId;
    })();

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(newUserId);
    return issueAuthResponse(req, res, user, 'Account registered successfully!', 201);
  } catch (error) {
    next(error);
  }
};

// 7. Password Login (Customer, Manager, Delivery Worker)
exports.login = (req, res, next) => {
  try {
    const { identifier, email, password, role } = req.body;
    const rawId = (identifier || email || '').trim();

    if (!rawId || !password) {
      return res.status(400).json({ success: false, message: 'Please provide your email/mobile number and password.' });
    }

    let user;
    if (rawId.includes('@')) {
      user = db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(rawId.toLowerCase());
    } else {
      const normalizedPhone = normalizeIndianPhone(rawId) || rawId;
      user = db.prepare('SELECT * FROM users WHERE phone = ? OR phone = ? OR LOWER(email) = ?').get(normalizedPhone, rawId, rawId.toLowerCase());
    }

    if (!user || !user.password_hash) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. If you created your account with OTP, please sign in with OTP.'
      });
    }

    if (role && user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `Unauthorized portal. This account is registered as a ${user.role.replace('_', ' ')}.`
      });
    }

    if (user.status === 'pending') {
      return res.status(403).json({ success: false, message: 'Your delivery partner application is pending admin approval.' });
    }
    if (user.status === 'deleted') {
      return res.status(401).json({ success: false, message: 'This account has been permanently deleted.' });
    }
    if (user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'Your account is deactivated. Please contact support.' });
    }

    if (!bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ success: false, message: 'Invalid email/mobile number or password.' });
    }

    ensureCart(user.id);
    return issueAuthResponse(req, res, user, `Welcome back, ${user.name}!`);
  } catch (error) {
    next(error);
  }
};

// 8. Secure Logout (Revokes Session Server-Side & Clears Cookie)
exports.logout = (req, res) => {
  if (req.sessionJti) {
    revokeSession(req.sessionJti);
  }
  clearAuthCookie(res);
  return res.json({ success: true, message: 'Logged out securely.' });
};

// 9. Get Current User Profile & Saved Addresses
exports.getMe = (req, res, next) => {
  try {
    const user = db.prepare(`SELECT ${USER_PUBLIC_COLS} FROM users WHERE id = ?`).get(req.user.id);
    const addresses = db.prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC').all(req.user.id);
    const address = addresses.find((a) => a.is_default === 1) || addresses[0] || null;
    return res.json({ success: true, user, address, addresses });
  } catch (error) {
    next(error);
  }
};

// 10. Update Profile
exports.updateProfile = (req, res, next) => {
  try {
    const { name, avatar } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Name is required.' });
    }

    db.prepare(`
      UPDATE users SET name = ?, avatar = COALESCE(?, avatar), updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(name.trim(), avatar || null, req.user.id);

    const updatedUser = db.prepare(`SELECT ${USER_PUBLIC_COLS} FROM users WHERE id = ?`).get(req.user.id);
    return res.json({ success: true, message: 'Profile updated successfully.', user: updatedUser });
  } catch (error) {
    next(error);
  }
};

// 11. Address Management (Multi-address with default selection)
exports.getAddresses = (req, res, next) => {
  try {
    const addresses = db.prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC').all(req.user.id);
    return res.json({ success: true, addresses });
  } catch (error) {
    next(error);
  }
};

exports.saveAddress = (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      id,
      house_number,
      street,
      area,
      city,
      state,
      postal_code,
      country = 'India',
      landmark,
      delivery_instructions,
      is_default = true
    } = req.body;

    if (!house_number || !city || !postal_code) {
      return res.status(400).json({ success: false, message: 'House number, city, and postal code are required.' });
    }

    if (country === 'India' && !/^\d{6}$/.test(String(postal_code).trim())) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 6-digit Indian PIN code.' });
    }

    const addressId = db.transaction(() => {
      if (is_default) {
        db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(userId);
      }

      if (id) {
        const owned = db.prepare('SELECT id FROM addresses WHERE id = ? AND user_id = ?').get(id, userId);
        if (!owned) {
          const err = new Error('Address not found.');
          err.status = 404;
          throw err;
        }
        db.prepare(`
          UPDATE addresses SET
            house_number = ?, street = ?, area = ?, city = ?, state = ?, postal_code = ?,
            country = ?, landmark = ?, delivery_instructions = ?, is_default = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ? AND user_id = ?
        `).run(
          house_number.trim(), (street || '').trim(), (area || '').trim(), city.trim(),
          (state || '').trim(), String(postal_code).trim(), country.trim(),
          (landmark || '').trim(), (delivery_instructions || '').trim(), is_default ? 1 : 0, id, userId
        );
        return id;
      }

      const existingDefault = db.prepare('SELECT id FROM addresses WHERE user_id = ? AND is_default = 1').get(userId);
      if (existingDefault && req.body.createNew !== true) {
        db.prepare(`
          UPDATE addresses SET
            house_number = ?, street = ?, area = ?, city = ?, state = ?, postal_code = ?,
            country = ?, landmark = ?, delivery_instructions = ?, is_default = 1, updated_at = CURRENT_TIMESTAMP
          WHERE id = ? AND user_id = ?
        `).run(
          house_number.trim(), (street || '').trim(), (area || '').trim(), city.trim(),
          (state || '').trim(), String(postal_code).trim(), country.trim(),
          (landmark || '').trim(), (delivery_instructions || '').trim(), existingDefault.id, userId
        );
        return existingDefault.id;
      }

      const ins = db.prepare(`
        INSERT INTO addresses (
          user_id, house_number, street, area, city, state, postal_code, country, landmark, delivery_instructions, is_default
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        userId, house_number.trim(), (street || '').trim(), (area || '').trim(), city.trim(),
        (state || '').trim(), String(postal_code).trim(), country.trim(),
        (landmark || '').trim(), (delivery_instructions || '').trim(), is_default ? 1 : 0
      );
      return ins.lastInsertRowid;
    })();

    const address = db.prepare('SELECT * FROM addresses WHERE id = ?').get(addressId);
    const addresses = db.prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC').all(userId);

    return res.json({ success: true, message: 'Delivery address saved successfully.', address, addresses });
  } catch (error) {
    next(error);
  }
};

exports.deleteAddress = (req, res, next) => {
  try {
    const { id } = req.params;
    const owned = db.prepare('SELECT id, is_default FROM addresses WHERE id = ? AND user_id = ?').get(id, req.user.id);
    if (!owned) {
      return res.status(404).json({ success: false, message: 'Address not found.' });
    }
    db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(id, req.user.id);
    if (owned.is_default) {
      const nextAddr = db.prepare('SELECT id FROM addresses WHERE user_id = ? ORDER BY id DESC LIMIT 1').get(req.user.id);
      if (nextAddr) db.prepare('UPDATE addresses SET is_default = 1 WHERE id = ?').run(nextAddr.id);
    }
    const addresses = db.prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC').all(req.user.id);
    return res.json({ success: true, message: 'Address removed.', addresses });
  } catch (error) {
    next(error);
  }
};

// 12. Delivery Worker Self-Registration (Pending Admin Approval)
exports.registerWorker = (req, res, next) => {
  try {
    const { name, email, phone, password, confirmPassword } = req.body;
    const cleanEmail = normalizeEmail(email);
    const cleanPhone = normalizeIndianPhone(phone);

    if (!name || !String(name).trim() || !cleanEmail || !cleanPhone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Full name, valid email address, valid Indian mobile number (+91), and password are required.'
      });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
    }

    if (db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(cleanEmail)) {
      return res.status(409).json({ success: false, message: 'An account with this email address already exists.' });
    }
    if (db.prepare('SELECT id FROM users WHERE phone = ?').get(cleanPhone)) {
      return res.status(409).json({ success: false, message: 'An account with this mobile number already exists.' });
    }

    const password_hash = bcrypt.hashSync(password, bcrypt.genSaltSync(12));
    const result = db.prepare(`
      INSERT INTO users (name, email, phone, password_hash, role, status, email_verified, phone_verified)
      VALUES (?, ?, ?, ?, 'delivery_worker', 'pending', 0, 0)
    `).run(String(name).trim(), cleanEmail, cleanPhone, password_hash);

    // Notify active managers
    const managers = db.prepare("SELECT id FROM users WHERE role = 'manager' AND status = 'active'").all();
    const insertNotif = db.prepare(`
      INSERT INTO notifications (user_id, role, title, message, type, is_read)
      VALUES (?, 'manager', 'New Delivery Partner Application', ?, 'system', 0)
    `);
    for (const m of managers) {
      insertNotif.run(m.id, `${String(name).trim()} (${cleanEmail}) applied to join as a delivery worker. Review under Delivery Operations.`);
    }

    return res.status(201).json({
      success: true,
      message: 'Application submitted! An administrator will review and activate your delivery partner account.',
      worker: {
        id: result.lastInsertRowid,
        name: String(name).trim(),
        email: cleanEmail,
        phone: cleanPhone,
        role: 'delivery_worker',
        status: 'pending'
      }
    });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ success: false, message: 'An account with this email or mobile number already exists.' });
    }
    next(error);
  }
};

// 13. Customer Account Deletion — Step 1: Send Real Gmail/Email OTP
exports.requestDeleteAccountOtp = async (req, res, next) => {
  try {
    const user = db.prepare('SELECT id, role, email, email_verified, status FROM users WHERE id = ?').get(req.user.id);
    if (!user || user.status !== 'active') {
      return res.status(404).json({ success: false, message: 'Active account not found.' });
    }
    if (user.role !== 'customer') {
      return res.status(403).json({
        success: false,
        message: 'Self-service deletion is available for customer accounts only. Contact an administrator for staff accounts.'
      });
    }
    if (!user.email) {
      return res.status(400).json({
        success: false,
        message: 'Please link and verify an email/Gmail address in Account Settings before deleting your account.'
      });
    }
    if (!user.email_verified) {
      return res.status(400).json({
        success: false,
        message: 'Your registered email address must be verified first before deleting your account via email OTP.'
      });
    }

    const meta = await issueAndSendOtp({
      channel: 'email',
      target: user.email.toLowerCase(),
      purpose: 'delete_account',
      userId: user.id,
      ip: req.ip
    });

    return res.json({
      success: true,
      message: `A deletion confirmation OTP has been sent to ${user.email}.`,
      target: user.email,
      ...meta
    });
  } catch (error) {
    if (error.retryAfter) {
      return res.status(error.status || 429).json({
        success: false,
        code: error.code,
        retryAfter: error.retryAfter,
        message: error.message
      });
    }
    next(error);
  }
};

// 14. Customer Account Deletion — Step 2: Verify OTP & Anonymize Personal Data (Retain Financial Records)
exports.confirmDeleteAccount = (req, res, next) => {
  try {
    const { otp, confirmation } = req.body;
    if (confirmation !== true && confirmation !== 'DELETE') {
      return res.status(400).json({
        success: false,
        message: 'Please explicitly confirm permanent account deletion.'
      });
    }

    const user = db.prepare('SELECT id, role, email, email_verified, status FROM users WHERE id = ?').get(req.user.id);
    if (!user || user.status !== 'active' || user.role !== 'customer') {
      return res.status(403).json({ success: false, message: 'Unauthorized account deletion request.' });
    }
    if (!user.email || !user.email_verified) {
      return res.status(400).json({ success: false, message: 'A verified email address is required to confirm deletion.' });
    }

    // Verify OTP strictly on the server (consumes OTP atomically)
    const otpRec = verifyOtpRecord({
      channel: 'email',
      target: user.email.toLowerCase(),
      purpose: 'delete_account',
      otp,
      consume: true
    });
    if (otpRec.user_id && otpRec.user_id !== user.id) {
      return res.status(403).json({ success: false, message: 'OTP does not belong to this account.' });
    }

    const activeOrdersCount = db.prepare(`
      SELECT COUNT(*) as cnt FROM orders
      WHERE customer_id = ?
        AND order_status IN ('Order Placed', 'Order Confirmed', 'Assigned to Delivery Worker', 'Picked Up', 'Out for Delivery')
        AND payment_status != 'failed'
    `).get(user.id).cnt;

    if (activeOrdersCount > 0) {
      return res.status(409).json({
        success: false,
        message: `You have ${activeOrdersCount} active order(s) currently in progress. Please wait until delivery or cancellation completes before deleting your account.`
      });
    }

    db.transaction(() => {
      // Anonymize personal profile while preserving users.id for legally required order/payment foreign keys
      db.prepare(`
        UPDATE users SET
          name = 'Deleted Customer',
          email = NULL,
          phone = NULL,
          password_hash = NULL,
          avatar = NULL,
          firebase_uid = NULL,
          email_verified = 0,
          phone_verified = 0,
          status = 'deleted',
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(user.id);

      // Anonymize PII snapshots on historical orders & detach address FK BEFORE deleting addresses
      db.prepare(`
        UPDATE orders SET
          shipping_name = 'Deleted Customer',
          shipping_phone = 'REDACTED',
          shipping_address = 'REDACTED',
          shipping_landmark = NULL,
          delivery_instructions = NULL,
          special_notes = NULL,
          address_id = NULL
        WHERE customer_id = ?
      `).run(user.id);

      // Remove personal saved addresses, carts, wishlists, notifications
      db.prepare('DELETE FROM addresses WHERE user_id = ?').run(user.id);
      db.prepare('DELETE FROM wishlists WHERE user_id = ?').run(user.id);
      db.prepare('DELETE FROM notifications WHERE user_id = ?').run(user.id);
      const cart = db.prepare('SELECT id FROM carts WHERE user_id = ?').get(user.id);
      if (cart) {
        db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cart.id);
        db.prepare('DELETE FROM carts WHERE id = ?').run(cart.id);
      }

      // Consume any remaining OTPs and revoke ALL login sessions immediately
      db.prepare('UPDATE otp_verifications SET consumed_at = CURRENT_TIMESTAMP WHERE user_id = ? AND consumed_at IS NULL').run(user.id);
      revokeAllUserSessions(user.id);
    })();

    clearAuthCookie(res);
    return res.json({
      success: true,
      message: 'Your account has been permanently deleted and your personal data has been anonymized. Transaction records are retained only as required by law.'
    });
  } catch (error) {
    next(error);
  }
};
