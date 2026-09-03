'use strict';

const { translate } = require('../i18n/translator');

/**
 * i18n Middleware
 * Injects req.t(key, args) function into the request.
 * The language is resolved lazily when req.t is called, so it can pick up req.user if populated later.
 */
const i18nMiddleware = () => (req, res, next) => {
  req.t = (key, args = []) => {
    // 1. User preference (if authenticated and loaded)
    if (req.user && req.user.language) {
      return translate(key, req.user.language, args);
    }
    
    // 2. Cookie preference
    if (req.cookies && req.cookies.lang) {
      return translate(key, req.cookies.lang, args);
    }
    
    // 3. Accept-Language header
    const acceptLang = req.headers['accept-language'];
    if (acceptLang) {
      const primaryLang = acceptLang.split(',')[0].split('-')[0].toLowerCase();
      if (['en', 'fr', 'ar'].includes(primaryLang)) {
        return translate(key, primaryLang, args);
      }
    }
    
    // 4. Default
    return translate(key, 'fr', args);
  };
  
  next();
};

module.exports = { i18nMiddleware };
