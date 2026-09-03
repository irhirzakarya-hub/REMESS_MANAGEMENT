const express = require('express');
const router = express.Router();
const financeController = require('../controllers/finance.controller');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');
const { requireAnyPermission } = require('../../../core/middleware/role.middleware');
const { getUpload } = require('../../files/middlewares/upload.middleware');
const fileController = require('../../files/controllers/file.controller');

router.use(authMiddleware());

// ── Budget Lines ──────────────────────────────────────────────────────────────
router.post('/budget-lines', requireAnyPermission('budget.create'), financeController.createBudgetLine);
router.get('/budget-lines', financeController.getBudgetLines);
router.put('/budget-lines/:id', requireAnyPermission('budget.update'), financeController.updateBudgetLine);
router.delete('/budget-lines/:id', requireAnyPermission('budget.delete'), financeController.deleteBudgetLine);
router.post('/budget-lines/transfer', requireAnyPermission('budget.update'), financeController.transferBudget);
router.get('/budget-lines/transfers', financeController.getBudgetTransfers);

// ── Budget Alerts ─────────────────────────────────────────────────────────────
// GET /api/finance/budget-alerts?projectId=xxx&threshold=80
router.get('/budget-alerts', financeController.getBudgetAlerts);

// ── Operations (Journal Banque / Caisse) ──────────────────────────────────────
router.post('/operations', requireAnyPermission('operations.create'), financeController.addJournalOperation);
router.post('/tranches', requireAnyPermission('operations.create'), financeController.createTranche);
router.get('/tranches', financeController.getTranches);
router.put('/tranches/:id', requireAnyPermission('operations.update'), financeController.updateTranche);
router.delete('/tranches/:id', requireAnyPermission('operations.delete'), financeController.deleteTranche);
router.post('/tranches/:id/allocate', requireAnyPermission('operations.create'), financeController.allocateTranche);
router.get('/tranches/:id/allocations', financeController.getTrancheAllocations);
router.get('/operations', financeController.getOperations);
router.put('/operations/:id', requireAnyPermission('operations.update'), financeController.updateJournalOperation);
router.delete('/operations/:id', requireAnyPermission('operations.delete'), financeController.deleteJournalOperation);

// ── Pièces Justificatives (Attachments via GridFS) ────────────────────────────
// POST   /api/finance/operations/:id/attachments   → upload file
// DELETE /api/finance/operations/:id/attachments/:fileId → remove file
router.post(
  '/operations/:id/attachments',
  requireAnyPermission('operations.update'),
  (req, res, next) => getUpload().single('file')(req, res, next),
  fileController.filesErrorHandler,
  financeController.uploadOperationAttachment
);
router.delete(
  '/operations/:id/attachments/:fileId',
  requireAnyPermission('operations.update'),
  financeController.deleteOperationAttachment
);

// ── Report Periods ────────────────────────────────────────────────────────────
router.post('/report-periods', requireAnyPermission('reports.periods'), financeController.createReportPeriod);
router.get('/report-periods', financeController.getReportPeriods);
router.put('/report-periods/:id', requireAnyPermission('reports.periods'), financeController.updateReportPeriod);
router.delete('/report-periods/:id', requireAnyPermission('reports.periods'), financeController.deleteReportPeriod);

// ── Report ────────────────────────────────────────────────────────────────────
router.get('/report', financeController.getFinancialReport);

// ── Chart Data ────────────────────────────────────────────────────────────────
router.get('/project-chart', financeController.getProjectChartData);

module.exports = router;
