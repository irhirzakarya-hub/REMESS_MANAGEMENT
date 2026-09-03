'use strict';

/**
 * Language Service
 * @module modules/language/language.service
 */

const User = require('../../users/models/User');
const { ValidationError, NotFoundError } = require('../../../core/errors/types');

class LanguageService {
  static supportedLanguages() {
    return ['en', 'fr', 'ar'];
  }

  static isSupported(language) {
    return LanguageService.supportedLanguages().includes(language);
  }

  static validateLanguage(language) {
    if (!LanguageService.isSupported(language)) {
      throw new ValidationError('language.invalid_code');
    }
    return language;
  }

  static async updateUserLanguage(userId, language) {
    LanguageService.validateLanguage(language);

    const user = await User.findByIdAndUpdate(
      userId,
      { language },
      { new: true }
    ).lean();

    if (!user) {
      throw new NotFoundError('user.not_found');
    }

    return user;
  }

  static async getUserLanguage(userId) {
    const user = await User.findById(userId).select('language').lean();
    return user ? user.language : null;
  }
}

module.exports = LanguageService;
