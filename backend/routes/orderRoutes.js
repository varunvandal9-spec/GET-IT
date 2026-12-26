const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// Create order (Customer only)
router.post('/', authorize('customer'), orderController.createOrder);

// Get orders (Role-aware filtering)
router.get('/', orderController.getOrders);

// Get single order details
router.get('/:id', orderController.getOrderById);

// Cancel order
router.put('/:id/cancel', orderController.cancelOrder);

// Manager status override
router.put('/:id/status', authorize('manager'), orderController.updateOrderStatus);

module.exports = router;
