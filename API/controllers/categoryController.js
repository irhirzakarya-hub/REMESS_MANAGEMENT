const Category = require('../models/Category');

exports.createCategory = async (req, res, next) => {
  try {
    const categoryData = { ...req.body, createdBy: req.user._id };
    const category = await Category.create(categoryData);
    return res.status(201).json({ success: true, data: category });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ success: false, error: req.__('categories.already_exists') });
    }
    next(err);
  }
};

exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 }).populate('createdBy', 'fullName email');
    return res.status(200).json({ success: true, count: categories.length, data: categories });
  } catch (err) {
    next(err);
  }
};

exports.getCategoryById = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id).populate('createdBy', 'fullName email');
    if (!category) return res.status(404).json({ success: false, error: req.__('categories.not_found') });
    return res.status(200).json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!category) return res.status(404).json({ success: false, error: req.__('categories.not_found') });
    return res.status(200).json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) return res.status(404).json({ success: false, error: req.__('categories.not_found') });
    return res.status(200).json({ success: true, data: {} });
  } catch (err) {
    next(err);
  }
};
