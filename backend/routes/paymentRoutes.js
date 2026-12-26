const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticate, authorize } = require('../middleware/auth');

// Public webhook endpoint (secured strictly by HMAC-SHA256 x-razorpay-signature)
router.post('/razorpay/webhook', paymentController.handleWebhook);

// Customer Razorpay checkout endpoints
router.post('/razorpay/create-order', authenticate, authorize('customer'), paymentController.createRazorpayOrderHandler);
router.post('/razorpay/verify', authenticate, authorize('customer'), paymentController.verifyRazorpayPayment);
router.post('/razorpay/failure', authenticate, authorize('customer'), paymentController.recordPaymentFailure);

module.exports = router;
