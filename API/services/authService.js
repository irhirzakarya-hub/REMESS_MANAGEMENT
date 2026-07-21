const User = require("../models/User");
const bcrypt = require("bcryptjs");
const generateToken = require("../utils/generateToken");
const BlacklistToken = require('../models/blacklist');
const jwt = require('jsonwebtoken');
const ServiceError = require('../utils/ServiceError');
const { registerValidation, loginValidation } = require('../validations/authValidation');

exports.register = async (data) => {
  const { error } = registerValidation(data);
  if (error) {
    throw ServiceError.withRawMessage(400, error.details[0].message);
  }

  const { fullName, email, password, role } = data;

  const userExists = await User.findOne({ email });
  if (userExists) throw ServiceError.badRequest('auth.user_exists');

  const hashed = await bcrypt.hash(password, 10);

  const user = await User.create({
    fullName, email, password: hashed, role
  });

  return { user, token: generateToken(user._id) };
};

exports.login = async (data) => {
  const { error } = loginValidation(data);
  if (error) {
    throw ServiceError.withRawMessage(400, error.details[0].message);
  }

  const { email, password } = data;

  const user = await User.findOne({ email });
  if (!user) throw ServiceError.badRequest('auth.invalid_credentials');

  const match = await bcrypt.compare(password, user.password);
  if (!match) throw ServiceError.badRequest('auth.invalid_credentials');

  return { user, token: generateToken(user._id) };
};

exports.logout = async (user, authHeader) => {
  try {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw ServiceError.badRequest('auth.token_missing');
    }

    const token = authHeader.split(' ')[1];

    if (!user || !user._id) {
      throw ServiceError.unauthorized('auth.not_authenticated');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const blacklistToken = new BlacklistToken({
      token,
      user: user._id,
      expiresAt: new Date(decoded.exp * 1000)
    });

    await blacklistToken.save();

    return {
      success: true,
      messageKey: "auth.logout_success"
    };
  } catch (error) {
    if (error && (error instanceof ServiceError || (typeof error.message === 'string' && error.message.startsWith('auth.')))) {
      throw error;
    }
    throw ServiceError.badRequest('auth.logout_failed');
  }
};

exports.isTokenBlacklisted = async (token) => {
  const blacklistedToken = await BlacklistToken.findOne({ token });
  return !!blacklistedToken;
};
