# GET IT — Production E-Commerce & Delivery Management Platform
> **Tagline:** “Order It. Track It. Get It.”

A full-stack Indian e-commerce and delivery management platform with real OTP authentication (SMS +91 & Email / Firebase Auth), Razorpay payment integration with server-side HMAC-SHA256 verification, SQLite persistence, role-based access control, wishlists, discount coupons, product image galleries & uploads, real-time authenticated WebSocket notifications, and an admin operations dashboard.

---

## 1. Quick Start

```powershell
cd "c:\Users\megha\OneDrive\Desktop\db\get-it"

# 1. Generate your local .env with a fresh random JWT_SECRET
npm run init:env

# 2. Fill in your real external API keys inside .env (see Section 2)

# 3. Build the React frontend
npm run build:client

# 4. Deactivate legacy seeded demo accounts (optional dry-run first)
npm run demo:purge
node backend/scripts/purgeDemoAccounts.js --confirm

# 5. Create your real Admin / Manager account
node backend/scripts/createAdmin.js --name "Your Name" --email "admin@yourdomain.com" --phone "+9198XXXXXXXX" --password "YourStrongPassword123!"

# 6. Start the server
npm start
```
Open **http://localhost:5000** (or run `npm run dev` for hot reload on **http://localhost:3000**).

---

## 2. Environment Variables (`.env`)

Copy [`.env.example`](.env.example) to `.env` (or run `npm run init:env`). **Never commit `.env` to Git.**

### Core Security (Required)
- `JWT_SECRET` — Minimum 32-character cryptographically random secret. Generate via:
  ```powershell
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- `NODE_ENV` — `development` or `production` (required `production` when deploying over HTTPS).
- `CORS_ORIGINS` — Comma-separated allowed origins (e.g. `https://yourdomain.com`).
- `DELIVERY_FEE` / `FREE_DELIVERY_THRESHOLD` — Server-enforced shipping pricing (INR).

### Option A: Mobile Number (+91) SMS OTP Login
Choose **one** provider and set `SMS_PROVIDER`:
1. **Twilio** (`SMS_PROVIDER=twilio`)
   - `TWILIO_ACCOUNT_SID`
   - `TWILIO_AUTH_TOKEN`
   - `TWILIO_PHONE_NUMBER` (e.g. `+1...` or DLT-approved Indian sender)
2. **MSG91** (`SMS_PROVIDER=msg91` — recommended for Indian DLT SMS)
   - `MSG91_AUTH_KEY`
   - `MSG91_TEMPLATE_ID` (DLT-approved OTP template ID)
   - `MSG91_SENDER_ID`
3. **Firebase Phone Authentication** (`SMS_PROVIDER=firebase`)
   - Enable **Phone** under Firebase Console → Authentication → Sign-in method.
   - Add your domain to Authorized Domains.
   - Set: `FIREBASE_PROJECT_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.
   - Backend endpoint `/api/auth/firebase/verify` cryptographically verifies Firebase RS256 ID tokens against Google's public X.509 certificates.

> **No Fake OTPs:** If no SMS provider is configured, `/api/auth/otp/request` honestly returns `503 Service Unavailable`.

### Option B: Email OTP Login & Registration Verification
Choose **one** provider and set `EMAIL_PROVIDER`:
1. **Free Gmail SMTP** (`EMAIL_PROVIDER=gmail` — **₹0, ~500 emails/day, recommended!**)
   - Turn ON **2-Step Verification** at https://myaccount.google.com/security
   - Create an App Password at https://myaccount.google.com/apppasswords (name it `GET IT`)
   - Paste these two lines into `.env`:
     - `GMAIL_USER=youraddress@gmail.com`
     - `GMAIL_APP_PASSWORD=abcd efgh ijkl mnop` (the 16-char code; spaces are stripped automatically)
   - When configured, **both** Email OTP Login and Registration automatically send real 6-digit OTPs!
2. **Generic TLS SMTP** (`EMAIL_PROVIDER=smtp`)
   - `SMTP_HOST`, `SMTP_PORT` (465), `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
3. **Resend** (`EMAIL_PROVIDER=resend`)
   - `RESEND_API_KEY`
   - `EMAIL_FROM` (e.g. `GET IT <no-reply@yourdomain.com>` — verify domain in Resend)
4. **Brevo** (`EMAIL_PROVIDER=brevo`)
   - `BREVO_API_KEY`
   - `EMAIL_FROM`

### Razorpay Payments (Test Mode First)
1. Create a Razorpay account and enable **Test Mode** in the Dashboard.
2. Generate API keys under **Account & Settings → API Keys**.
3. Set in `.env`:
   - `RAZORPAY_KEY_ID=rzp_test_...`
   - `RAZORPAY_KEY_SECRET=...` (backend ONLY — never exposed to frontend)
   - `RAZORPAY_WEBHOOK_SECRET=...` (configure webhook pointing to `POST https://yourdomain.com/api/payments/razorpay/webhook` for events `payment.captured` and `payment.failed`)

> **No Simulated Payments:** Online orders are created as `awaiting_payment` and are **only** marked `completed` / `Order Confirmed` after server-side HMAC-SHA256 signature verification (or verified webhook). If Razorpay keys are missing, checkout fails closed with `503`.

---

## 3. Database & Schema Migrations

The SQLite database (`database/getit.db`) runs idempotent migrations automatically on startup (`backend/config/migrate.js`) covering 19 tables:
- `users` (supports nullable unique email/phone for OTP-only users, `email_verified`, `phone_verified`, `firebase_uid`)
- `auth_sessions` (server-side JWT session revocation on logout)
- `otp_verifications` (salted SHA-256 OTP hashes, 5-min expiry, attempt limits, cooldown)
- `rate_limits` (persistent rate limiting surviving restarts)
- `addresses`, `categories`, `products`, `product_images` (multi-image gallery)
- `carts`, `cart_items`, `wishlists`
- `coupons`, `coupon_redemptions`
- `orders`, `order_items`, `payments`, `tracking_events`, `delivery_assignments`, `notifications`

For horizontal multi-instance cloud deployments, swap `backend/config/db.js` to PostgreSQL / Managed SQL (e.g. Supabase, Neon, RDS, AlloyDB).

---

## 4. Security Architecture

- **No hardcoded secrets, demo accounts, or default passwords** in application code.
- **Passwords & OTPs never stored in plain text** (`bcryptjs` cost 12 for passwords; CSPRNG + per-OTP salted SHA-256 for OTPs).
- **Server-side session revocation** via `auth_sessions` table + `HttpOnly; SameSite=Lax` cookie support.
- **Authenticated WebSockets**: Socket.IO verifies JWT + active session on handshake and derives room membership solely from the server-verified token.
- **Strict RBAC**: All admin routes (`/api/manager/*`, `/api/products` mutations, `/api/categories` mutations, `/api/coupons` CRUD, `/api/uploads/*`) enforce `authorize('manager')` on the server.
- **Image Upload Protection**: Magic-byte verification for JPEG/PNG/WebP, 5 MB max size, random UUID filenames, `X-Content-Type-Options: nosniff`.
- **Rate Limiting & Abuse Protection**: Persistent IP + target OTP rate limits, resend cooldowns, and brute-force auth caps.
- **Payment Integrity**: Server computes authoritative totals/coupons/shipping; verifies Razorpay HMAC-SHA256 signatures with `crypto.timingSafeEqual`; idempotent finalization prevents double stock deduction.

---

## 5. Verification & Testing

Run the automated production verification suite:
```powershell
npm test
```
It tests health & security headers, provider secret non-leakage, all 19 DB tables, fail-closed unconfigured OTP/Razorpay behavior, registration & +91 normalization, session persistence & logout revocation, strict 403 RBAC, product gallery, wishlist, cart, unverified online bypass blocking, Razorpay HMAC signature verification, coupon validation, COD order lifecycle, atomic stock decrement/restore, tracking events, and unauthenticated WebSocket rejection.

### Live Manual Verification Checklist (After Adding Your `.env` Keys)
1. **Mobile (+91) OTP**: Send real SMS OTP → verify on phone → log in → refresh → persists.
2. **Email OTP**: Send real email OTP → verify from inbox → link to existing mobile account in Profile.
3. **Razorpay Test Mode**: Use Razorpay test UPI (`success@razorpay`) and test failure card to confirm signature verification and failed payment recording.
4. **Admin Operations**: Log in with your `createAdmin.js` account → upload real product image → add category & coupon → process paid order → assign delivery worker.

---

## 6. Deployment Checklist

- Set `NODE_ENV=production` and run behind HTTPS (TLS termination via Nginx, Caddy, Cloudflare, Render, Railway, or Fly.io).
- Set strong `JWT_SECRET`, real production SMS/Email keys, and live Razorpay keys (`rzp_live_...`).
- Run `npm run demo:purge -- --confirm` and create real admin & delivery worker accounts.
- Mount persistent storage volumes for `database/` and `backend/uploads/`.
- Back up `database/getit.db` daily (using SQLite `.backup` or Litestream).
- Set up Razorpay webhook URL pointing to `/api/payments/razorpay/webhook`.
