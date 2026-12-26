const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/security');

const otpRequestLimiterIp = createRateLimiter({
  keyPrefix: 'otp_req_ip',
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many OTP requests from this IP. Please try again after 15 minutes.'
});

const otpRequestLimiterTarget = createRateLimiter({
  keyPrefix: 'otp_req_target',
  windowMs: 60 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => `${req.body?.channel || 'any'}:${String(req.body?.identifier || '').trim().toLowerCase()}`,
  message: 'Too many OTP requests for this phone/email. Please try again in an hour.'
});

const authAttemptLimiter = createRateLimiter({
  keyPrefix: 'auth_attempt',
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many sign-in attempts. Please wait 15 minutes before trying again.'
});

// Public capability status (no secrets)
router.get('/providers', authController.getProviders);

// OTP flows (Option A: SMS +91, Option B: Email)
router.post('/otp/request', otpRequestLimiterIp, otpRequestLimiterTarget, authController.requestOtp);
router.post('/otp/verify', authAttemptLimiter, authController.verifyOtp);

// Firebase ID Token verification flow
router.post('/firebase/verify', authAttemptLimiter, authController.verifyFirebase);

// Real password reset via OTP
router.post('/password/reset', authAttemptLimiter, authController.resetPasswordWithOtp);

// Password registration & login
router.post('/register', authAttemptLimiter, authController.register);
router.post('/worker/register', authAttemptLimiter, authController.registerWorker);
router.post('/login', authAttemptLimiter, authController.login);

// Customer account deletion with real verified email/Gmail OTP
router.post('/delete-account/request-otp', authenticate, otpRequestLimiterIp, otpRequestLimiterTarget, authController.requestDeleteAccountOtp);
router.post('/delete-account/confirm', authenticate, authAttemptLimiter, authController.confirmDeleteAccount);

// Logout (works even if token already expired on client)
router.post('/logout', optionalAuth, authController.logout);

// Authenticated account & identity linking
router.get('/me', authenticate, authController.getMe);
router.put('/profile', authenticate, authController.updateProfile);
router.post('/link/request-otp', authenticate, otpRequestLimiterTarget, authController.requestLinkOtp);
router.post('/link/verify-otp', authenticate, authAttemptLimiter, authController.verifyLinkOtp);

// Multi-address management
router.get('/addresses', authenticate, authController.getAddresses);
router.post('/address', authenticate, authController.saveAddress);
router.put('/address', authenticate, authController.saveAddress);
router.delete('/addresses/:id', authenticate, authController.deleteAddress);

module.exports = router;
