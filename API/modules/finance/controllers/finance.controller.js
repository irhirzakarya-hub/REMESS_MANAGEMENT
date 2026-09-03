const financeService = require('../services/finance.service');
const reportPeriodService = require('../services/reportPeriod.service');
const { asyncHandler } = require('../../../core/middleware/async.middleware');
const fileService = require('../../files/services/file.service');
const logService = require('../../logs/services/log.service');
const JournalOperation = require('../models/JournalOperation');

exports.createBudgetLine = asyncHandler(async (req, res) => {
  const budgetLine = await financeService.createBudgetLine(req.body);
  await logService.logAction(req.user._id, 'BUDGET_LINES', 'CREATE', budgetLine._id, { code: budgetLine.code, intitule: budgetLine.intitule });
  res.status(201).json({ success: true, data: budgetLine, message: req.t('messages.budget_line_created') });
});

exports.getBudgetLines = asyncHandler(async (req, res) => {
  const { projectId } = req.query;
  const computedLines = await financeService.getBudgetLines(projectId);
  res.status(200).json({ success: true, count: computedLines.length, data: computedLines });
});

exports.updateBudgetLine = asyncHandler(async (req, res) => {
  const oldLine = await require('../models/BudgetLine').findById(req.params.id).lean();
  const budgetLine = await financeService.updateBudgetLine(req.params.id, req.body);
  await logService.logAction(req.user._id, 'BUDGET_LINES', 'UPDATE', budgetLine._id, { code: budgetLine.code, intitule: budgetLine.intitule }, oldLine, budgetLine);
  res.status(200).json({ success: true, data: budgetLine, message: req.t('messages.budget_line_updated') });
});

exports.deleteBudgetLine = asyncHandler(async (req, res) => {
  const budgetLine = await require('../models/BudgetLine').findById(req.params.id);
  await financeService.deleteBudgetLine(req.params.id);
  await logService.logAction(req.user._id, 'BUDGET_LINES', 'DELETE', req.params.id, {
    code: budgetLine ? budgetLine.code : 'Inconnu',
    intitule: budgetLine ? budgetLine.intitule : ''
  });
  res.status(200).json({ success: true, data: {}, message: req.t('messages.budget_line_deleted') });
});

exports.addJournalOperation = asyncHandler(async (req, res) => {
  const project = await require('../../projects/models/Project').findById(req.body.projectId).lean();
  
  const operationData = { 
    ...req.body, 
    createdBy: req.user._id,
    bankAccountId: req.body.bankAccountId || req.body.bank_account_id || (project ? project.bankAccount : null),
    beneficiaire: req.body.beneficiaire || (project ? project.bailleur : ''),
  };
  delete operationData.bank_account_id; // clean up alias
  const operation = await financeService.addJournalOperation(operationData);
  await logService.logAction(req.user._id, 'OPERATIONS', 'CREATE', operation._id, {
    type: operation.journalType,
    amount: operation.debit || operation.credit,
    numero_operation: operation.numero_operation
  });
  res.status(201).json({ success: true, data: operation, message: req.t('messages.operation_added') });
});

// --- Tranches CRUD ---
exports.createTranche = asyncHandler(async (req, res) => {
  const data = { ...req.body, createdBy: req.user._id };
  const tranche = await financeService.createTranche(data);
  await logService.logAction(req.user._id, 'TRANCHES', 'CREATE', tranche._id, { libelle: tranche.libelle, montant: tranche.montant_total });
  res.status(201).json({ success: true, data: tranche, message: req.t('messages.tranche_created') || 'Tranche created' });
});

exports.getTranches = asyncHandler(async (req, res) => {
  const { projectId } = req.query;
  const tranches = await financeService.getTranches(projectId);
  res.status(200).json({ success: true, count: tranches.length, data: tranches });
});

exports.updateTranche = asyncHandler(async (req, res) => {
  const data = { ...req.body, createdBy: req.user._id };
  const tranche = await financeService.updateTranche(req.params.id, data);
  await logService.logAction(req.user._id, 'TRANCHES', 'UPDATE', tranche._id, { libelle: tranche.libelle, statut: tranche.statut });
  res.status(200).json({ success: true, data: tranche, message: req.t('messages.tranche_updated') || 'Tranche updated' });
});

exports.deleteTranche = asyncHandler(async (req, res) => {
  await financeService.deleteTranche(req.params.id);
  await logService.logAction(req.user._id, 'TRANCHES', 'DELETE', req.params.id, {});
  res.status(200).json({ success: true, data: {}, message: req.t('messages.tranche_deleted') || 'Tranche deleted' });
});

exports.allocateTranche = asyncHandler(async (req, res) => {
  const { allocations } = req.body;
  const createdAllocations = await financeService.allocateTranche(req.params.id, allocations, req.user._id);
  await logService.logAction(req.user._id, 'TRANCHES', 'ALLOCATE', req.params.id, { count: createdAllocations.length });
  res.status(201).json({ success: true, data: createdAllocations, message: req.t('messages.tranche_allocated') || 'Tranche allocated' });
});

exports.getTrancheAllocations = asyncHandler(async (req, res) => {
  const allocations = await financeService.getTrancheAllocations(req.params.id);
  res.status(200).json({ success: true, count: allocations.length, data: allocations });
});

exports.getOperations = asyncHandler(async (req, res) => {
  const { journalType, projectId } = req.query;
  const result = await financeService.getOperations(journalType, projectId, req.query);
  res.status(200).json({ success: true, count: result.operations?.length, data: result });
});

exports.updateJournalOperation = asyncHandler(async (req, res) => {
  const oldOp = await JournalOperation.findById(req.params.id);
  const project = await require('../../projects/models/Project').findById(req.body.projectId || oldOp.projectId).lean();
  
  const updateData = { ...req.body };
  if (!updateData.bankAccountId && !updateData.bank_account_id && project?.bankAccount) {
    updateData.bankAccountId = project.bankAccount;
  }
  if (!updateData.beneficiaire && project?.bailleur) {
    updateData.beneficiaire = project.bailleur;
  }

  const updatedOperation = await financeService.updateJournalOperation(req.params.id, updateData);
  await logService.logAction(req.user._id, 'OPERATIONS', 'UPDATE', updatedOperation._id, { type: updatedOperation.journalType, numero_operation: updatedOperation.numero_operation }, oldOp, updatedOperation);
  res.status(200).json({ success: true, data: updatedOperation, message: req.t('messages.operation_updated') });
});

exports.deleteJournalOperation = asyncHandler(async (req, res) => {
  const operation = await JournalOperation.findById(req.params.id);
  await financeService.deleteJournalOperation(req.params.id);
  await logService.logAction(req.user._id, 'OPERATIONS', 'DELETE', req.params.id, {
    numero_operation: operation ? operation.numero_operation : 'Inconnu',
    libelle: operation ? operation.libelle : '',
    amount: operation ? (operation.debit || operation.credit) : 0,
    journalType: operation ? operation.journalType : ''
  });
  res.status(200).json({ success: true, data: {}, message: req.t('messages.operation_deleted') });
});

// --- Report Periods CRUD ---
exports.createReportPeriod = asyncHandler(async (req, res) => {
  const periodData = { ...req.body, createdBy: req.user._id };
  const period = await reportPeriodService.createReportPeriod(periodData);
  res.status(201).json({ success: true, data: period, message: req.t('messages.period_created') });
});

exports.getReportPeriods = asyncHandler(async (req, res) => {
  const { projectId } = req.query;
  if (!projectId) return res.status(400).json({ success: false, error: 'projectId is required' });
  const periods = await reportPeriodService.getReportPeriodsByProject(projectId);
  res.status(200).json({ success: true, count: periods.length, data: periods });
});

exports.updateReportPeriod = asyncHandler(async (req, res) => {
  const period = await reportPeriodService.updateReportPeriod(req.params.id, req.body);
  res.status(200).json({ success: true, data: period, message: req.t('messages.period_updated') });
});

exports.deleteReportPeriod = asyncHandler(async (req, res) => {
  await reportPeriodService.deleteReportPeriod(req.params.id);
  res.status(200).json({ success: true, data: {}, message: req.t('messages.period_deleted') });
});

// --- Financial Reports ---
exports.getFinancialReport = asyncHandler(async (req, res) => {
  const { projectId, reportPeriodId } = req.query;
  const reportData = await financeService.getFinancialReport(projectId, reportPeriodId);
  res.status(200).json({ success: true, ...reportData });
});

exports.getProjectChartData = asyncHandler(async (req, res) => {
  const { projectId, startDate, endDate } = req.query;
  const chartData = await financeService.getProjectChartData(projectId, startDate, endDate);
  res.status(200).json({ success: true, data: chartData });
});

exports.transferBudget = asyncHandler(async (req, res) => {
  const transfer = await financeService.transferBudget(req.body, req.user._id);
  await logService.logAction(req.user._id, 'OPERATIONS', 'UPDATE', null, { details: 'Budget transfer', amount: req.body.amount });
  res.status(200).json({ success: true, data: transfer, message: req.t('messages.budget_transferred') });
});

exports.getBudgetTransfers = asyncHandler(async (req, res) => {
  const { projectId } = req.query;
  const transfers = await financeService.getBudgetTransfers(projectId);
  res.status(200).json({ success: true, count: transfers.length, data: transfers });
});

// ─── Pièces Justificatives (Attachments) ──────────────────────────────────────

/**
 * POST /finance/operations/:id/attachments
 * Uploads a file and attaches it to a JournalOperation.
 * Uses the existing fileController / GridFS infrastructure.
 */
exports.uploadOperationAttachment = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: req.t('files.no_file') });
  }

  const meta = fileService.getUploadedFileMeta(req.file);

  const operation = await JournalOperation.findByIdAndUpdate(
    req.params.id,
    {
      $push: {
        attachments: {
          fileId: meta.id,
          filename: meta.filename || req.file.originalname,
          contentType: meta.contentType,
          uploadedAt: new Date()
        }
      }
    },
    { new: true }
  );

  if (!operation) {
    return res.status(404).json({ success: false, message: req.t('finance.not_found') });
  }

  await logService.logAction(req.user._id, 'ATTACHMENTS', 'UPLOAD', operation._id, {
    fileId: meta.id,
    filename: meta.filename,
    operation: operation.numero_operation
  });

  res.status(200).json({ success: true, data: operation, message: req.t('files.uploaded') });
});

/**
 * DELETE /finance/operations/:id/attachments/:fileId
 * Removes an attachment from an operation and deletes it from GridFS.
 */
exports.deleteOperationAttachment = asyncHandler(async (req, res) => {
  const { id, fileId } = req.params;

  await fileService.deleteFileById(fileId);

  const operation = await JournalOperation.findByIdAndUpdate(
    id,
    { $pull: { attachments: { fileId: require('mongoose').Types.ObjectId.createFromHexString(fileId) } } },
    { new: true }
  );

  if (!operation) {
    return res.status(404).json({ success: false, message: req.t('finance.not_found') });
  }

  await logService.logAction(req.user._id, 'ATTACHMENTS', 'DELETE', operation._id, {
    fileId,
    operation: operation.numero_operation
  });

  res.status(200).json({ success: true, data: operation, message: req.t('files.deleted') });
});

// ─── Budget Alerts ────────────────────────────────────────────────────────────

/**
 * GET /finance/budget-alerts?projectId=xxx&threshold=80
 * Returns budget lines that have exceeded the given threshold (default 80%).
 */
exports.getBudgetAlerts = asyncHandler(async (req, res) => {
  const { projectId, threshold = 80 } = req.query;
  const thresholdNum = Number(threshold);

  const lines = await financeService.getBudgetLines(projectId);

  const alerts = lines
    .filter(line => line.budget_prevu > 0 && line.taux_consomme >= thresholdNum)
    .map(line => ({
      _id: line._id,
      code: line.code,
      intitule: line.intitule,
      budget_prevu: line.budget_prevu,
      depenses_reelles: line.depenses_reelles,
      taux_consomme: line.taux_consomme,
      solde_restant: line.solde_restant,
      severity: line.taux_consomme >= 100 ? 'critical' : line.taux_consomme >= thresholdNum ? 'warning' : 'ok'
    }));

  res.status(200).json({
    success: true,
    count: alerts.length,
    data: alerts
  });
});
