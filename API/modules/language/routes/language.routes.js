'use strict';

/**
 * Language Routes
 * @module modules/language/language.routes
 */

const router = require('express').Router();
const LanguageController = require('../controllers/language.controller');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');

router.get('/available', LanguageController.getAvailableLanguages);

router.get('/guest', LanguageController.getGuestLanguage);
router.put('/guest', LanguageController.updateGuestLanguage);

router.get('/', authMiddleware(), LanguageController.getLanguage);
router.put('/', authMiddleware(), LanguageController.updateLanguage);

module.exports = router;
