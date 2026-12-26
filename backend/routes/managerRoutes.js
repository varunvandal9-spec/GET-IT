const express = require('express');
const router = express.Router();
const managerController = require('../controllers/managerController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.use(authorize('manager'));

// Dashboard stats & charts
router.get('/stats', managerController.getDashboardStats);

// Customer management
router.get('/customers', managerController.getCustomers);
router.get('/customers/:id', managerController.getCustomerDetails);

// Delivery workers management
router.get('/workers', managerController.getWorkers);
router.post('/workers', managerController.createWorker);
router.put('/workers/:id', managerController.updateWorker);
router.put('/workers/:id/approve', managerController.approveWorker);
router.delete('/workers/:id/reject', managerController.rejectWorker);
router.put('/workers/:id/status', managerController.toggleWorkerStatus);

module.exports = router;
