const express = require('express');
const router = express.Router();
const financeController = require('../controllers/financeController');
const authMiddleware = require('../middlewares/authMiddleware');

router.use(authMiddleware);

// Budget Lines
router.post('/budget-lines', financeController.createBudgetLine);
router.get('/budget-lines', financeController.getBudgetLines);
router.put('/budget-lines/:id', financeController.updateBudgetLine);
router.delete('/budget-lines/:id', financeController.deleteBudgetLine);

// Operations (Journal Banque / Caisse)
router.post('/operations', financeController.addJournalOperation);
router.get('/operations', financeController.getOperations);
router.put('/operations/:id', financeController.updateJournalOperation);
router.delete('/operations/:id', financeController.deleteJournalOperation);

// Report Periods
router.post('/report-periods', financeController.createReportPeriod);
router.get('/report-periods', financeController.getReportPeriods);
router.put('/report-periods/:id', financeController.updateReportPeriod);
router.delete('/report-periods/:id', financeController.deleteReportPeriod);

// Report
router.get('/report', financeController.getFinancialReport);

module.exports = router;
