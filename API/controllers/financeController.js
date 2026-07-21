const BudgetLine = require('../models/BudgetLine');
const JournalOperation = require('../models/JournalOperation');
const ReportPeriod = require('../models/ReportPeriod');
const Project = require('../models/Project');

exports.createBudgetLine = async (req, res, next) => {
  try {
    const budgetLine = await BudgetLine.create(req.body);
    return res.status(201).json({ success: true, data: budgetLine });
  } catch (err) {
    next(err);
  }
};

exports.getBudgetLines = async (req, res, next) => {
  try {
    const { projectId } = req.query;
    const query = projectId ? { projectId } : {};
    const lines = await BudgetLine.find(query).populate('categoryId', 'name description').lean();

    // Dynamically calculate expenses and incomes for all these lines
    const lineIds = lines.map(l => l._id);
    const operationsSummary = await JournalOperation.aggregate([
      { $match: { ligne_budgetaire_id: { $in: lineIds }, statut: 'valide' } },
      { 
        $group: { 
          _id: "$ligne_budgetaire_id", 
          totalDebit: { $sum: "$debit" },
          totalCredit: { $sum: "$credit" }
        } 
      }
    ]);

    const opsMap = {};
    operationsSummary.forEach(op => {
      opsMap[op._id.toString()] = {
        debit: op.totalDebit || 0,
        credit: op.totalCredit || 0
      };
    });

    const computedLines = lines.map(line => {
      const prevu = line.budget_prevu || 0;
      const reelles = opsMap[line._id.toString()]?.debit || 0;
      const recettes = opsMap[line._id.toString()]?.credit || 0;
      
      const totalDispo = prevu + recettes;
      const restant = totalDispo - reelles;
      
      let taux_consomme = 0;
      let taux_restant = totalDispo > 0 ? 100 : 0;
      
      if (totalDispo > 0) {
        taux_consomme = Math.round((reelles / totalDispo) * 1000) / 10;
        taux_restant = Math.round((restant / totalDispo) * 1000) / 10;
      }
      
      return {
        ...line,
        depenses_reelles: reelles,
        recettes_reelles: recettes,
        total_disponible: totalDispo,
        solde_restant: restant,
        taux_consomme,
        taux_restant
      };
    });

    return res.status(200).json({ success: true, count: computedLines.length, data: computedLines });
  } catch (err) {
    next(err);
  }
};

exports.updateBudgetLine = async (req, res, next) => {
  try {
    const budgetLine = await BudgetLine.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!budgetLine) return res.status(404).json({ success: false, error: req.__('finance.not_found') || 'Not found' });
    return res.status(200).json({ success: true, data: budgetLine });
  } catch (err) {
    next(err);
  }
};

exports.deleteBudgetLine = async (req, res, next) => {
  try {
    const budgetLine = await BudgetLine.findByIdAndDelete(req.params.id);
    if (!budgetLine) return res.status(404).json({ success: false, error: req.__('finance.not_found') || 'Not found' });
    return res.status(200).json({ success: true, data: {} });
  } catch (err) {
    next(err);
  }
};

exports.addJournalOperation = async (req, res, next) => {
  try {
    const operationData = { ...req.body, createdBy: req.user._id };
    
    // Generate an automatic operation number
    const count = await JournalOperation.countDocuments();
    operationData.numero_operation = `OP-${operationData.journalType.substring(0, 2)}-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;

    const operation = await JournalOperation.create(operationData);

    // Removed error-prone cache update logic

    return res.status(201).json({ success: true, data: operation });
  } catch (err) {
    next(err);
  }
};

exports.getOperations = async (req, res, next) => {
  try {
    const { journalType, projectId } = req.query;
    const query = {};
    if (journalType) query.journalType = journalType;
    if (projectId) query.projectId = projectId;

    const operations = await JournalOperation.find(query)
      .populate('ligne_budgetaire_id')
      .sort({ date: -1 });

    return res.status(200).json({ success: true, count: operations.length, data: operations });
  } catch (err) {
    next(err);
  }
};

exports.updateJournalOperation = async (req, res, next) => {
  try {
    const oldOperation = await JournalOperation.findById(req.params.id);
    if (!oldOperation) return res.status(404).json({ success: false, error: req.__('finance.not_found') || 'Not found' });

    // Cache logic removed

    const updatedOperation = await JournalOperation.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    // Cache logic removed

    return res.status(200).json({ success: true, data: updatedOperation });
  } catch (err) {
    next(err);
  }
};

exports.deleteJournalOperation = async (req, res, next) => {
  try {
    const operation = await JournalOperation.findById(req.params.id);
    if (!operation) return res.status(404).json({ success: false, error: req.__('finance.not_found') || 'Not found' });

    // Cache logic removed

    await JournalOperation.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, data: {} });
  } catch (err) {
    next(err);
  }
};

// --- Report Periods CRUD ---

exports.createReportPeriod = async (req, res, next) => {
  try {
    const periodData = { ...req.body, createdBy: req.user._id };
    const period = await ReportPeriod.create(periodData);
    return res.status(201).json({ success: true, data: period });
  } catch (err) {
    next(err);
  }
};

exports.getReportPeriods = async (req, res, next) => {
  try {
    const { projectId } = req.query;
    if (!projectId) return res.status(400).json({ success: false, error: 'projectId is required' });
    const periods = await ReportPeriod.find({ projectId }).sort({ startDate: 1 });
    return res.status(200).json({ success: true, count: periods.length, data: periods });
  } catch (err) {
    next(err);
  }
};

exports.updateReportPeriod = async (req, res, next) => {
  try {
    const period = await ReportPeriod.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!period) return res.status(404).json({ success: false, error: req.__('finance.not_found') || 'Not found' });
    return res.status(200).json({ success: true, data: period });
  } catch (err) {
    next(err);
  }
};

exports.deleteReportPeriod = async (req, res, next) => {
  try {
    const period = await ReportPeriod.findByIdAndDelete(req.params.id);
    if (!period) return res.status(404).json({ success: false, error: req.__('finance.not_found') || 'Not found' });
    return res.status(200).json({ success: true, data: {} });
  } catch (err) {
    next(err);
  }
};

// --- Financial Reports ---

exports.getFinancialReport = async (req, res, next) => {
  try {
    const { projectId, reportPeriodId } = req.query;
    
    let startDate = null;
    let endDate = null;
    let reportName = projectId ? 'Project Report' : 'Global Report';

    if (reportPeriodId) {
      const period = await ReportPeriod.findById(reportPeriodId);
      if (!period) return res.status(404).json({ success: false, error: req.__('finance.report_period_not_found') });
      startDate = period.startDate;
      endDate = period.endDate;
      reportName = period.name;
    }

    // Fetch active projects to filter global report
    const activeProjects = await Project.find({ isDeleted: false }).select('_id').lean();
    const activeProjectIds = activeProjects.map(p => p._id.toString());

    // 1. Fetch budget lines to map line -> category and calculate budget per category
    const budgetQuery = projectId ? { projectId } : { projectId: { $in: activeProjectIds } };
    const budgetLines = await BudgetLine.find(budgetQuery).populate('categoryId').lean();
    const budgetLineCategoryMap = {};
    const categoryBudgetMap = {};
    const categoryBudgetLinesMap = {};
    let globalBudgetTotal = 0;

    budgetLines.forEach(bl => {
      const catName = bl.categoryId ? bl.categoryId.name : req.__('finance.uncategorized');
      budgetLineCategoryMap[bl._id.toString()] = catName;
      
      const budget = bl.budget_prevu || 0;
      categoryBudgetMap[catName] = (categoryBudgetMap[catName] || 0) + budget;
      globalBudgetTotal += budget;
      
      if (!categoryBudgetLinesMap[catName]) categoryBudgetLinesMap[catName] = [];
      categoryBudgetLinesMap[catName].push({
        _id: bl._id,
        code: bl.code,
        intitule: bl.intitule,
        unite: bl.unite,
        nbre_unites: bl.nbre_unites,
        valeur_unitaire: bl.valeur_unitaire,
        budget_prevu: budget,
        depenses_reelles: 0
      });
    });

    // 2. Fetch all valid operations for this project/global
    const opQuery = { statut: 'valide' };
    if (projectId) {
      opQuery.projectId = projectId;
    } else {
      opQuery.projectId = { $in: activeProjectIds };
    }
    
    if (startDate || endDate) {
      opQuery.date = {};
      if (startDate) opQuery.date.$gte = new Date(startDate);
      if (endDate) opQuery.date.$lte = new Date(endDate);
    }
    
    // Sort by date ascending (creation time)
    const allOperations = await JournalOperation.find(opQuery).sort({ date: 1, createdAt: 1 }).lean();

    // 3. Group operations by Category
    const categoryGroups = {};

    // Initialize all categories that have a budget, even if they have no operations yet
    Object.keys(categoryBudgetMap).forEach(catName => {
      categoryGroups[catName] = {
        categoryName: catName,
        budget_prevu: categoryBudgetMap[catName],
        totalDebit: 0,
        totalCredit: 0,
        solde_restant: categoryBudgetMap[catName],
        taux_execution: 0,
        operations: [],
        budgetLines: categoryBudgetLinesMap[catName] || []
      };
    });

    allOperations.forEach(op => {
      // Find category name
      let categoryName = req.__('finance.uncategorized');
      if (op.ligne_budgetaire_id && budgetLineCategoryMap[op.ligne_budgetaire_id.toString()]) {
        categoryName = budgetLineCategoryMap[op.ligne_budgetaire_id.toString()];
      }

      if (!categoryGroups[categoryName]) {
        categoryGroups[categoryName] = {
          categoryName: categoryName,
          budget_prevu: categoryBudgetMap[categoryName] || 0,
          totalDebit: 0,
          totalCredit: 0,
          solde_restant: categoryBudgetMap[categoryName] || 0,
          taux_execution: 0,
          operations: [],
          budgetLines: categoryBudgetLinesMap[categoryName] || []
        };
      }

      categoryGroups[categoryName].operations.push({
        numero_operation: op.numero_operation,
        date: op.date,
        journalType: op.journalType,
        libelle: op.libelle,
        debit: op.debit,
        credit: op.credit,
        statut: op.statut,
        createdAt: op.createdAt
      });
      
      if (op.ligne_budgetaire_id && op.debit > 0) {
         const blIdStr = op.ligne_budgetaire_id.toString();
         const bls = categoryGroups[categoryName].budgetLines;
         const blIndex = bls.findIndex(b => b._id.toString() === blIdStr);
         if (blIndex !== -1) {
            bls[blIndex].depenses_reelles += op.debit;
         }
      }
      
      categoryGroups[categoryName].totalDebit += op.debit || 0;
      categoryGroups[categoryName].totalCredit += op.credit || 0;
    });

    // Convert to array and calculate final percentages per category
    const categoriesArray = Object.values(categoryGroups).map(cat => {
      const totalDispo = cat.budget_prevu + cat.totalCredit;
      cat.solde_restant = totalDispo - cat.totalDebit;
      cat.taux_execution = totalDispo > 0 ? Math.round((cat.totalDebit / totalDispo) * 1000) / 10 : 0;
      return cat;
    });

    // Calculate Grand Totals
    const grandTotalDebit = categoriesArray.reduce((acc, cat) => acc + cat.totalDebit, 0);
    const grandTotalCredit = categoriesArray.reduce((acc, cat) => acc + cat.totalCredit, 0);
    const globalDispo = globalBudgetTotal + grandTotalCredit;

    return res.status(200).json({
      success: true,
      reportName,
      startDate,
      endDate,
      data: {
        categories: categoriesArray,
        resume: {
          budget_total: globalBudgetTotal,
          total_debit: Math.round(grandTotalDebit * 100) / 100,
          total_credit: Math.round(grandTotalCredit * 100) / 100,
          solde_restant: Math.round((globalDispo - grandTotalDebit) * 100) / 100,
          taux_execution_global: globalDispo > 0 ? Math.round((grandTotalDebit / globalDispo) * 1000) / 10 : 0
        }
      }
    });

  } catch (err) {
    next(err);
  }
};
