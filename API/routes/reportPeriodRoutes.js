const express = require('express');
const router = express.Router();
const reportPeriodController = require('../controllers/reportPeriodController');
const authMiddleware = require('../middlewares/authMiddleware');

router.use(authMiddleware);

router.post('/', reportPeriodController.createReportPeriod);
router.get('/project/:projectId', reportPeriodController.getReportPeriodsByProject);

module.exports = router;
