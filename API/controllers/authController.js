const authService = require("../services/authService");

exports.register = async (req, res, next) => {
  try {
    const result = await authService.register(req.body);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const result = await authService.login(req.body);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
};

// controllers/authController.js
exports.logout = async (req, res, next) => {
  try {
    const result = await authService.logout(req.user, req.headers.authorization);
    if (result && result.messageKey) {
      const { messageKey, ...rest } = result;
      return res.json({ ...rest, message: req.__(messageKey) });
    }
    return res.json(result);
  } catch (err) {
    return next(err);
  }
};
