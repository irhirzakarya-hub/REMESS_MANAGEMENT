const LanguageService = require('../services/languageService');
const ServiceError = require('../utils/ServiceError');

exports.updateGuestLanguage = async (req, res, next) => {
  try {
    const { language } = req.body;
    LanguageService.validateLanguage(language);

    if (req.setLocale) req.setLocale(language);
    res.cookie('lang', language, {
      maxAge: 30 * 24 * 60 * 60 * 1000,
      httpOnly: true
    });

    return res.json({
      success: true,
      message: req.__('language.update_success'),
      language
    });
  } catch (error) {
    return next(error);
  }
};

exports.getGuestLanguage = async (req, res, next) => {
  try {
    const language = (req.getLocale && req.getLocale()) || (req.cookies && req.cookies.lang) || 'en';
    return res.json({ success: true, language });
  } catch (error) {
    return next(error);
  }
};

exports.updateLanguage = async (req, res, next) => {
  try {
    const { language } = req.body;
    const userId = req.user.id;

    const user = await LanguageService.updateUserLanguage(userId, language);

    // Apply language for current response + store cookie (also useful for mobile/web clients)
    if (req.setLocale) req.setLocale(language);
    res.cookie('lang', language, {
      maxAge: 30 * 24 * 60 * 60 * 1000,
      httpOnly: true
    });

    return res.json({
      success: true,
      message: req.__('language.update_success'),
      user
    });
  } catch (error) {
    return next(error);
  }
};

exports.getLanguage = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const language = (await LanguageService.getUserLanguage(userId)) || 'en';

    return res.json({
      success: true,
      language
    });
  } catch (error) {
    return next(error);
  }
};
