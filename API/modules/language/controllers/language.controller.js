'use strict';

/**
 * Language Controller
 * @module modules/language/language.controller
 */

const LanguageService = require('../services/language.service');
const { asyncHandler } = require('../../../core/middleware/async.middleware');

const LanguageController = {
  getAvailableLanguages: asyncHandler(async (req, res) => {
    const languages = LanguageService.supportedLanguages();
    return res.sendSuccess(languages);
  }),

  updateGuestLanguage: asyncHandler(async (req, res) => {
    const { language } = req.body;
    LanguageService.validateLanguage(language);
    return res.sendSuccess({ message: 'messages.language_updated', language });
  }),

  getGuestLanguage: asyncHandler(async (req, res) => {
    const language = (req.cookies && req.cookies.lang) || 'en';
    return res.sendSuccess({ language });
  }),

  updateLanguage: asyncHandler(async (req, res) => {
    const { language } = req.body;
    const user = await LanguageService.updateUserLanguage(req.user._id, language);
    return res.sendSuccess({ message: 'messages.language_updated', user });
  }),

  getLanguage: asyncHandler(async (req, res) => {
    const language = (await LanguageService.getUserLanguage(req.user._id)) || 'en';
    return res.sendSuccess({ language });
  }),
};

module.exports = LanguageController;
