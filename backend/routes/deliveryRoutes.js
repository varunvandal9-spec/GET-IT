const express = require('express');
const router = express.Router();
const deliveryController = require('../controllers/deliveryController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// Manager assigns worker to order
router.post('/assign', authorize('manager'), deliveryController.assignDelivery);

// Delivery Worker updates status (Picked Up, Out for Delivery, Delivered, Failed)
router.put('/:id/status', authorize('delivery_worker', 'manager'), deliveryController.updateDeliveryStatus);

// Worker stats
router.get('/stats', authorize('delivery_worker'), deliveryController.getDeliveryStats);

module.exports = router;
