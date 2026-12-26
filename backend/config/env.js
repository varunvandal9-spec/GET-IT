const crypto = require('crypto');

const DEV_EPHEMERAL_SECRET = crypto.randomBytes(48).toString('hex');

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim().length >= 32) {
    return secret.trim();
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable must be set (minimum 32 characters) in production.');
  }
  if (!getJwtSecret._warned) {
    console.warn('⚠️  WARNING: JWT_SECRET is not set in .env (min 32 chars). Using an ephemeral secret for this session only — tokens will reset on restart. Run: node backend/scripts/initEnv.js');
    getJwtSecret._warned = true;
  }
  return DEV_EPHEMERAL_SECRET;
}

function getProviderStatus() {
  const smsProvider = (process.env.SMS_PROVIDER || '').toLowerCase().trim();
  const twilioReady = Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER);
  const msg91Ready = Boolean(process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID);
  const firebaseServerReady = Boolean(process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID);
  const firebaseClientReady = Boolean(
    process.env.VITE_FIREBASE_API_KEY &&
    process.env.VITE_FIREBASE_AUTH_DOMAIN &&
    process.env.VITE_FIREBASE_PROJECT_ID &&
    process.env.VITE_FIREBASE_APP_ID
  );

  const emailProvider = (process.env.EMAIL_PROVIDER || '').toLowerCase().trim();
  const gmailReady = Boolean(
    (process.env.GMAIL_USER || '').trim() &&
    (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '').length >= 8
  );
  const smtpReady = Boolean(
    (process.env.SMTP_HOST || '').trim() &&
    (process.env.SMTP_USER || '').trim() &&
    (process.env.SMTP_PASS || '').trim()
  );
  const resendReady = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
  const brevoReady = Boolean(process.env.BREVO_API_KEY && process.env.EMAIL_FROM);

  const smsConfigured =
    (smsProvider === 'twilio' && twilioReady) ||
    (smsProvider === 'msg91' && msg91Ready) ||
    (smsProvider === 'firebase' && firebaseServerReady && firebaseClientReady);

  const emailConfigured =
    (emailProvider === 'gmail' && gmailReady) ||
    (emailProvider === 'smtp' && smtpReady) ||
    (emailProvider === 'resend' && resendReady) ||
    (emailProvider === 'brevo' && brevoReady);

  const razorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

  return {
    smsProvider: smsProvider || null,
    smsConfigured,
    emailProvider: emailProvider || null,
    emailConfigured,
    firebaseConfigured: firebaseServerReady && firebaseClientReady,
    razorpayConfigured,
    razorpayKeyId: razorpayConfigured ? process.env.RAZORPAY_KEY_ID : null,
    razorpayWebhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
    deliveryFee: Number(process.env.DELIVERY_FEE ?? 50),
    freeDeliveryThreshold: Number(process.env.FREE_DELIVERY_THRESHOLD ?? 1000),
    otpExpiryMinutes: Number(process.env.OTP_EXPIRY_MINUTES ?? 5),
    otpResendCooldownSeconds: Number(process.env.OTP_RESEND_COOLDOWN_SECONDS ?? 60),
    otpMaxAttempts: Number(process.env.OTP_MAX_ATTEMPTS ?? 5),
    firebaseClientConfig: firebaseClientReady
      ? {
          apiKey: process.env.VITE_FIREBASE_API_KEY,
          authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
          projectId: process.env.VITE_FIREBASE_PROJECT_ID,
          appId: process.env.VITE_FIREBASE_APP_ID
        }
      : null
  };
}

module.exports = {
  getJwtSecret,
  getProviderStatus
};
