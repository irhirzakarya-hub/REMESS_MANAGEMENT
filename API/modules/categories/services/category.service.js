'use strict';

/**
 * Category Service
 * @module modules/categories/category.service
 */

const Category = require('../models/Category');
const { ConflictError, NotFoundError } = require('../../../core/errors/types');

const CategoryService = {
  async createCategory(data, userId) {
    try {
      return await Category.create({ ...data, createdBy: userId });
    } catch (err) {
      if (err.code === 11000) {
        throw new ConflictError('Category with this name already exists', 'name');
      }
      throw err;
    }
  },

  async getCategories() {
    return Category.find()
      .sort({ name: 1 })
      .populate('createdBy', 'fullName email')
      .lean();
  },

  async getCategoryById(id) {
    const category = await Category.findById(id)
      .populate('createdBy', 'fullName email')
      .lean();

    if (!category) throw new NotFoundError('Category not found');
    return category;
  },

  async updateCategory(id, updateData) {
    const category = await Category.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).lean();

    if (!category) throw new NotFoundError('Category not found');
    return category;
  },

  async deleteCategory(id) {
    const category = await Category.findByIdAndDelete(id).lean();
    if (!category) throw new NotFoundError('Category not found');
    return category;
  },
};

module.exports = CategoryService;
