'use strict';

/**
 * Category Controller
 * @module modules/categories/category.controller
 */

const CategoryService = require('../services/category.service');
const { asyncHandler } = require('../../../core/middleware/async.middleware');

const CategoryController = {
  createCategory: asyncHandler(async (req, res) => {
    const category = await CategoryService.createCategory(req.body, req.user._id);
    return res.sendCreated({ message: 'Category created successfully', data: category });
  }),

  getCategories: asyncHandler(async (req, res) => {
    const categories = await CategoryService.getCategories();
    return res.sendSuccess(categories);
  }),

  getCategoryById: asyncHandler(async (req, res) => {
    const category = await CategoryService.getCategoryById(req.params.id);
    return res.sendSuccess(category);
  }),

  updateCategory: asyncHandler(async (req, res) => {
    const category = await CategoryService.updateCategory(req.params.id, req.body);
    return res.sendSuccess({ message: 'Category updated successfully', data: category });
  }),

  deleteCategory: asyncHandler(async (req, res) => {
    await CategoryService.deleteCategory(req.params.id);
    return res.sendSuccess({ message: 'Category deleted successfully' });
  }),
};

module.exports = CategoryController;
