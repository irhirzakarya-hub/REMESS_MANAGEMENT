'use strict';

/**
 * Category Routes
 * @module modules/categories/category.routes
 */

const router = require('express').Router();
const CategoryController = require('../controllers/category.controller');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');
const { requireAnyPermission } = require('../../../core/middleware/role.middleware');
const { validateBody } = require('../../../core/middleware/validate.middleware');
const { categorySchema } = require('../validations/category.validation');

router.use(authMiddleware());

router.route('/')
  .get(CategoryController.getCategories)
  .post(validateBody(categorySchema), requireAnyPermission('categories.create'), CategoryController.createCategory);

router.route('/:id')
  .get(CategoryController.getCategoryById)
  .put(validateBody(categorySchema), requireAnyPermission('categories.update'), CategoryController.updateCategory)
  .delete(requireAnyPermission('categories.delete'), CategoryController.deleteCategory);

module.exports = router;
