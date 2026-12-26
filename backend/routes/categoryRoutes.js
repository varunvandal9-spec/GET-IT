const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', categoryController.listCategories);
router.post('/', authenticate, authorize('manager'), categoryController.createCategory);
router.put('/:id', authenticate, authorize('manager'), categoryController.updateCategory);
router.delete('/:id', authenticate, authorize('manager'), categoryController.deleteCategory);

module.exports = router;
