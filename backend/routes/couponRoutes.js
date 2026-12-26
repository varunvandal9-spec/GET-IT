const express = require('express');
const router = express.Router();
const couponController = require('../controllers/couponController');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/validate', authenticate, couponController.validateCoupon);

router.get('/', authenticate, authorize('manager'), couponController.listCoupons);
router.post('/', authenticate, authorize('manager'), couponController.createCoupon);
router.put('/:id', authenticate, authorize('manager'), couponController.updateCoupon);
router.delete('/:id', authenticate, authorize('manager'), couponController.deleteCoupon);

module.exports = router;
