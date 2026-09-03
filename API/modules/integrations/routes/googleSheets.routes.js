const express = require('express');
const router = express.Router();
const googleSheetsController = require('../controllers/googleSheets.controller');

router.post('/sync', googleSheetsController.syncOperations);

module.exports = router;
