const BudgetLine = require('../models/BudgetLine');
const JournalOperation = require('../models/JournalOperation');
const ReportPeriod = require('../models/ReportPeriod');
const Project = require('../../projects/models/Project');
const BudgetTransfer = require('../models/BudgetTransfer');
const Tranche = require('../models/Tranche');
const TrancheAllocation = require('../models/TrancheAllocation');
const ServiceError = require('../../../core/errors/types');
const mongoose = require('mongoose');

exports.createBudgetLine = async (data) => {
  return await BudgetLine.create(data);
};

exports.getBudgetLines = async (projectId) => {
  const query = projectId ? { projectId } : {};
  const lines = await BudgetLine.find(query).populate('categoryId', 'name description').lean();

  let projectIds = lines.map(l => l.projectId);
  if (projectId) {
    projectIds = [new mongoose.Types.ObjectId(projectId)];
  }

  const projects = await Project.findNotDeleted({ _id: { $in: projectIds } }).lean();
  const projMap = {};
  projects.forEach(p => projMap[p._id.toString()] = p.budget_conventionne || 0);

  const lineIds = lines.map(l => l._id);

  // Run aggregations in parallel for maximum speed
  const [operationsSummary, projectOpsSummary, allocationsSummary, transfersSummary] = await Promise.all([
    JournalOperation.aggregate([
      { $match: { ligne_budgetaire_id: { $in: lineIds }, statut: 'valide' } },
      {
        $group: {
          _id: "$ligne_budgetaire_id",
          totalDebit: { $sum: "$debit" },
          creditOfficiel: { $sum: { $cond: [{ $eq: ["$source_financement", "BUDGET_OFFICIEL"] }, "$credit", 0] } },
          creditExterne: { $sum: { $cond: [{ $eq: ["$source_financement", "FINANCEMENT_EXTERNE"] }, "$credit", 0] } }
        }
      }
    ]),
    JournalOperation.aggregate([
      { $match: { projectId: { $in: projectIds }, statut: 'valide' } },
      {
        $group: {
          _id: "$projectId",
          totalEncaisseOfficiel: { $sum: { $cond: [{ $eq: ["$source_financement", "BUDGET_OFFICIEL"] }, "$credit", 0] } },
          totalEncaisseExterne: { $sum: { $cond: [{ $eq: ["$source_financement", "FINANCEMENT_EXTERNE"] }, "$credit", 0] } }
        }
      }
    ]),
    TrancheAllocation.aggregate([
      { $match: { ligneBudgetaireId: { $in: lineIds } } },
      {
        $group: {
          _id: "$ligneBudgetaireId",
          totalAllocated: { $sum: "$montant" }
        }
      }
    ]),
    BudgetTransfer.aggregate([
      { $match: { $or: [{ sourceLineId: { $in: lineIds } }, { destinationLineId: { $in: lineIds } }] } },
      {
        $facet: {
          emitted: [
            { $match: { sourceLineId: { $in: lineIds } } },
            { $group: { _id: "$sourceLineId", total: { $sum: "$amount" } } }
          ],
          received: [
            { $match: { destinationLineId: { $in: lineIds } } },
            { $group: { _id: "$destinationLineId", total: { $sum: "$amount" } } }
          ]
        }
      }
    ])
  ]);

  const opsMap = {};
  operationsSummary.forEach(op => {
    opsMap[op._id.toString()] = {
      debit: op.totalDebit || 0,
      creditOfficiel: op.creditOfficiel || 0,
      creditExterne: op.creditExterne || 0
    };
  });

  const projEncaisseMap = {};
  projectOpsSummary.forEach(p => {
    projEncaisseMap[p._id.toString()] = p.totalEncaisseOfficiel || 0;
  });

  const allocMap = {};
  allocationsSummary.forEach(a => {
    allocMap[a._id.toString()] = a.totalAllocated || 0;
  });

  const transferEmiMap = {};
  transfersSummary[0]?.emitted?.forEach(t => transferEmiMap[t._id.toString()] = t.total);
  
  const transferRecuMap = {};
  transfersSummary[0]?.received?.forEach(t => transferRecuMap[t._id.toString()] = t.total);

  return lines.map(line => {
    const reelles = opsMap[line._id.toString()]?.debit || 0;
    const recettesOfficielles = opsMap[line._id.toString()]?.creditOfficiel || 0;
    const recettesExternes = opsMap[line._id.toString()]?.creditExterne || 0;
    const allocatedTranche = allocMap[line._id.toString()] || 0;
    
    const virementRecu = transferRecuMap[line._id.toString()] || 0;
    const virementEmis = transferEmiMap[line._id.toString()] || 0;
    
    const totalRecettes = recettesOfficielles + recettesExternes + allocatedTranche + virementRecu - virementEmis;

    const projIdStr = line.projectId.toString();
    const budgetConventionne = projMap[projIdStr] || 0;
    const totalEncaisseProject = projEncaisseMap[projIdStr] || 0;

    // Preserved contractual budget ceiling for this line
    const budgetPrevuContrat = line.budget_prevu || 0;

    // Remaining vs Contract ceiling
    const soldeContrat = budgetPrevuContrat - reelles;
    // Remaining vs Actual Cash Received/Allocated
    const soldeDisponible = totalRecettes - reelles;

    // Taux d'exécution par rapport au contrat
    const taux_exec_contrat = budgetPrevuContrat > 0
      ? Math.round((reelles / budgetPrevuContrat) * 1000) / 10
      : null;

    // Taux d'exécution par rapport aux recettes reçues
    const taux_exec_recu = totalRecettes > 0
      ? Math.round((reelles / totalRecettes) * 1000) / 10
      : null;

    const taux_consomme = taux_exec_contrat !== null
      ? taux_exec_contrat
      : (taux_exec_recu !== null ? taux_exec_recu : 0);

    const pct_budget_conventionne = budgetConventionne > 0 ? Math.round((budgetPrevuContrat / budgetConventionne) * 1000) / 10 : 0;
    const pct_total_encaisse = totalEncaisseProject > 0 ? Math.round((totalRecettes / totalEncaisseProject) * 1000) / 10 : 0;

    return {
      ...line,
      budget_prevu: budgetPrevuContrat, // Budget prévu au contrat/avenant (المتفق عليه)
      budget_recu: totalRecettes,      // المال الذي دخل وخصصته لهذا السطر (Tranches/Recettes)
      depenses_reelles: reelles,       // Dépenses supportées (المصاريف الفعلية)
      recettes_reelles: totalRecettes,
      solde_contrat: soldeContrat,
      solde_restant: soldeDisponible,
      solde_disponible: soldeDisponible,
      taux_exec_contrat,               // % Exécution vs Contrat
      taux_exec_recu,                  // % Exécution vs Recettes/Tranches
      taux_consomme,
      pct_budget_conventionne,
      pct_total_encaisse
    };
  });
};

exports.updateBudgetLine = async (id, updateData) => {
  const budgetLine = await BudgetLine.findByIdAndUpdate(id, updateData, { new: true, runValidators: true }).lean();
  if (!budgetLine) throw new (require('../../../core/errors/types').NotFoundError)('finance.not_found');
  return budgetLine;
};

exports.deleteBudgetLine = async (id) => {
  const budgetLine = await BudgetLine.findByIdAndDelete(id).lean();
  if (!budgetLine) throw new (require('../../../core/errors/types').NotFoundError)('finance.not_found');
  return budgetLine;
};

exports.addJournalOperation = async (operationData) => {
  const count = await JournalOperation.countDocuments();
  operationData.numero_operation = `OP-${operationData.journalType.substring(0, 2)}-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;
  return await JournalOperation.create(operationData);
};

exports.createTranche = async (data) => {
  return await Tranche.create(data);
};

exports.getTranches = async (projectId) => {
  const query = projectId ? { projectId: new mongoose.Types.ObjectId(projectId) } : {};
  return await Tranche.aggregate([
    { $match: query },
    {
      $lookup: {
        from: 'trancheallocations',
        localField: '_id',
        foreignField: 'trancheId',
        as: 'allocations'
      }
    },
    {
      $addFields: {
        totalAllocated: { $sum: '$allocations.montant' }
      }
    },
    { $project: { allocations: 0 } }, // hide the full allocations array from the main list to save bandwidth
    { $sort: { createdAt: -1 } }
  ]);
};

exports.updateTranche = async (id, updateData) => {
  const tranche = await Tranche.findById(id);
  if (!tranche) throw new (require('../../../core/errors/types').NotFoundError)('finance.not_found');

  // If changing status to ENCAISSEE, create JournalOperation
  if (updateData.statut === 'ENCAISSEE' && tranche.statut !== 'ENCAISSEE' && !tranche.journalOperationId) {
    const count = await JournalOperation.countDocuments();
    const op = await JournalOperation.create({
      projectId: tranche.projectId,
      numero_operation: `OP-BA-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`,
      date: updateData.date_encaissement || Date.now(),
      journalType: 'BANQUE',
      libelle: `Encaissement Tranche: ${tranche.libelle}`,
      debit: 0,
      credit: updateData.montant_total || tranche.montant_total,
      source_financement: 'BUDGET_OFFICIEL',
      statut: 'valide',
      createdBy: updateData.createdBy || tranche.createdBy
    });
    updateData.journalOperationId = op._id;
  }

  Object.assign(tranche, updateData);
  await tranche.save();
  return tranche;
};

exports.deleteTranche = async (id) => {
  const tranche = await Tranche.findById(id);
  if (!tranche) throw new (require('../../../core/errors/types').NotFoundError)('finance.not_found');

  if (tranche.journalOperationId) {
    await JournalOperation.findByIdAndDelete(tranche.journalOperationId);
  }
  await TrancheAllocation.deleteMany({ trancheId: id });
  await tranche.deleteOne();
  return tranche;
};

exports.allocateTranche = async (trancheId, allocations, userId) => {
  const tranche = await Tranche.findById(trancheId).lean();
  if (!tranche) throw new (require('../../../core/errors/types').NotFoundError)('finance.not_found');

  if (tranche.statut !== 'ENCAISSEE') {
    throw new (require('../../../core/errors/types').ValidationError)('finance.tranche_not_received');
  }

  const existingAllocations = await TrancheAllocation.find({ trancheId }).lean();
  const alreadyAllocated = existingAllocations.reduce((acc, a) => acc + a.montant, 0);

  let newAllocationTotal = 0;
  allocations.forEach(a => newAllocationTotal += a.montant);

  if (alreadyAllocated + newAllocationTotal > tranche.montant_total) {
    throw new (require('../../../core/errors/types').ValidationError)('finance.allocation_exceeds_tranche');
  }

  const allocationsToInsert = allocations.map(a => ({
    trancheId,
    ligneBudgetaireId: a.ligneBudgetaireId,
    montant: a.montant,
    createdBy: userId
  }));

  return await TrancheAllocation.insertMany(allocationsToInsert);
};

exports.getTrancheAllocations = async (trancheId) => {
  return await TrancheAllocation.find({ trancheId }).populate('ligneBudgetaireId', 'code intitule').lean();
};

exports.getOperations = async (journalType, projectId, queryOptions = {}) => {
  const query = {};
  if (journalType && journalType !== 'all') query.journalType = journalType;
  if (projectId) query.projectId = projectId;

  if (queryOptions.budgetLineId && queryOptions.budgetLineId !== 'all') query.ligne_budgetaire_id = queryOptions.budgetLineId;
  const fType = queryOptions.filterType || queryOptions.type;
  if (fType === 'credit') query.credit = { $gt: 0 };
  if (fType === 'debit') query.debit = { $gt: 0 };

  if (queryOptions.startDate || queryOptions.endDate) {
    query.date = {};
    if (queryOptions.startDate) query.date.$gte = new Date(queryOptions.startDate);
    if (queryOptions.endDate) query.date.$lte = new Date(queryOptions.endDate);
  }

  const options = {
    ...queryOptions,
    populate: 'ligne_budgetaire_id',
    sort: { date: -1 }
  };

  const paginatedResult = await JournalOperation.paginate(query, options);

  // Maintain backward compatibility structure for frontend if needed, or adapt frontend
  return {
    operations: paginatedResult.docs,
    totalOperations: paginatedResult.meta.total,
    totalPages: paginatedResult.meta.totalPages,
    currentPage: paginatedResult.meta.page
  };
};

exports.updateJournalOperation = async (id, updateData) => {
  const oldOperation = await JournalOperation.findById(id).lean();
  if (!oldOperation) throw new (require('../../../core/errors/types').NotFoundError)('finance.not_found');

  return await JournalOperation.findByIdAndUpdate(id, updateData, { new: true, runValidators: true }).lean();
};

exports.deleteJournalOperation = async (id) => {
  const operation = await JournalOperation.findByIdAndDelete(id).lean();
  if (!operation) throw new (require('../../../core/errors/types').NotFoundError)('finance.not_found');
  return operation;
};

exports.getFinancialReport = async (projectId, reportPeriodId) => {
  let startDate = null;
  let endDate = null;
  let reportName = projectId ? 'Project Report' : 'Global Report';

  if (reportPeriodId) {
    const period = await ReportPeriod.findById(reportPeriodId).lean();
    if (!period) throw new (require('../../../core/errors/types').NotFoundError)('finance.report_period_not_found');
    startDate = period.startDate;
    endDate = period.endDate;
    reportName = period.name;
  }

  const activeProjects = await Project.findNotDeleted().lean();
  const activeProjectIds = activeProjects.map(p => p._id.toString());

  let budget_conventionne = 0;
  if (projectId) {
    const project = activeProjects.find(p => p._id.toString() === projectId);
    if (project) budget_conventionne = project.budget_conventionne || 0;
  } else {
    budget_conventionne = activeProjects.reduce((sum, p) => sum + (p.budget_conventionne || 0), 0);
  }

  const budgetQuery = projectId ? { projectId } : { projectId: { $in: activeProjectIds } };
  const budgetLines = await BudgetLine.find(budgetQuery).populate('categoryId').lean();

  const budgetLineCategoryMap = {};
  const categoryBudgetMap = {};
  const categoryBudgetLinesMap = {};
  let globalBudgetTotal = 0;

  budgetLines.forEach(bl => {
    const catName = bl.categoryId ? bl.categoryId.name : 'finance.uncategorized';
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

  const opQuery = { statut: 'valide' };
  if (projectId) opQuery.projectId = projectId;
  else opQuery.projectId = { $in: activeProjectIds };

  if (startDate || endDate) {
    opQuery.date = {};
    if (startDate) opQuery.date.$gte = new Date(startDate);
    if (endDate) opQuery.date.$lte = new Date(endDate);
  }

  const allOperations = await JournalOperation.find(opQuery).sort({ date: 1, createdAt: 1 }).lean();
  const categoryGroups = {};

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
    let categoryName = 'finance.uncategorized';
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
      if (blIndex !== -1) bls[blIndex].depenses_reelles += op.debit;
    }

    categoryGroups[categoryName].totalDebit += op.debit || 0;
    categoryGroups[categoryName].totalCredit += op.credit || 0;
  });

  const categoriesArray = Object.values(categoryGroups).map(cat => {
    const totalDispo = cat.totalCredit;
    cat.solde_restant = totalDispo - cat.totalDebit;
    cat.taux_execution = totalDispo > 0 ? Math.round((cat.totalDebit / totalDispo) * 1000) / 10 : 0;
    return cat;
  });

  const grandTotalDebit = allOperations.reduce((acc, op) => acc + (op.debit || 0), 0);
  const grandTotalCreditOfficiel = allOperations.reduce((acc, op) => acc + (op.source_financement === 'BUDGET_OFFICIEL' ? (op.credit || 0) : 0), 0);
  const grandTotalCreditExterne = allOperations.reduce((acc, op) => acc + (op.source_financement === 'FINANCEMENT_EXTERNE' ? (op.credit || 0) : 0), 0);
  const grandTotalCredit = grandTotalCreditOfficiel + grandTotalCreditExterne;

  return {
    reportName,
    startDate,
    endDate,
    data: {
      categories: categoriesArray,
      resume: {
        budget_total: globalBudgetTotal,
        budget_conventionne: budget_conventionne,
        total_debit: Math.round(grandTotalDebit * 100) / 100,
        total_credit_officiel: Math.round(grandTotalCreditOfficiel * 100) / 100,
        total_credit_externe: Math.round(grandTotalCreditExterne * 100) / 100,
        total_credit: Math.round(grandTotalCredit * 100) / 100,
        taux_encaissement: budget_conventionne > 0 ? Math.round((grandTotalCreditOfficiel / budget_conventionne) * 1000) / 10 : 0,
        reste_a_encaisser: budget_conventionne - grandTotalCreditOfficiel,
        solde_restant: Math.round((grandTotalCredit - grandTotalDebit) * 100) / 100,
        taux_execution_global: grandTotalCredit > 0 ? Math.round((grandTotalDebit / grandTotalCredit) * 1000) / 10 : 0
      }
    }
  };
};

exports.getProjectChartData = async (projectId, startDate, endDate) => {
  if (!projectId) throw new (require('../../../core/errors/types').ValidationError)('finance.project_id_required');

  const project = await Project.findById(projectId).lean();
  if (!project) throw new (require('../../../core/errors/types').NotFoundError)('projects.not_found');

  const totalBudget = project.budget_conventionne || 0;

  const query = { projectId, statut: 'valide' };
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) query.date.$lte = new Date(endDate);
  }

  const operations = await JournalOperation.find(query).sort({ date: 1, createdAt: 1 }).lean();

  const chartData = [];
  let cumulativeReceived = 0;
  let cumulativeExpenses = 0;

  if (operations.length === 0 && !startDate && !endDate) {
    chartData.push({
      date: new Date().toISOString().split('T')[0].substring(0, 7),
      totalBudget,
      cumulativeReceived: 0,
      cumulativeExpenses: 0,
      idealBalance: totalBudget,
      actualBalance: 0
    });
    return chartData;
  }

  let earliestDate = startDate ? new Date(startDate) : new Date();
  let latestDate = endDate ? new Date(endDate) : new Date();

  if (operations.length > 0) {
    const times = operations.map(o => new Date(o.date).getTime());
    if (!startDate) earliestDate = new Date(Math.min(...times));
    if (!endDate) latestDate = new Date(Math.max(...times));
  }

  const groupedByMonth = {};
  let current = new Date(earliestDate.getFullYear(), earliestDate.getMonth(), 1);
  const end = new Date(latestDate.getFullYear(), latestDate.getMonth(), 1);

  while (current <= end) {
    const monthStr = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}`;
    groupedByMonth[monthStr] = { credit: 0, debit: 0 };
    current.setMonth(current.getMonth() + 1);
  }

  operations.forEach(op => {
    const date = new Date(op.date);
    const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (!groupedByMonth[monthStr]) groupedByMonth[monthStr] = { credit: 0, debit: 0 };
    groupedByMonth[monthStr].credit += op.credit || 0;
    groupedByMonth[monthStr].debit += op.debit || 0;
  });

  const sortedMonths = Object.keys(groupedByMonth).sort();

  sortedMonths.forEach(month => {
    cumulativeReceived += groupedByMonth[month].credit;
    cumulativeExpenses += groupedByMonth[month].debit;
    chartData.push({
      date: month,
      totalBudget,
      cumulativeReceived,
      cumulativeExpenses,
      idealBalance: totalBudget - cumulativeExpenses,
      actualBalance: cumulativeReceived - cumulativeExpenses
    });
  });

  return chartData;
};

exports.transferBudget = async (data, userId) => {
  const { projectId, sourceLineId, destinationLineId, transferMode, percentage, amount: reqAmount, reason } = data;

  if (!projectId || !sourceLineId || !destinationLineId) {
    throw new (require('../../../core/errors/types').ValidationError)('finance.missing_fields');
  }

  if (sourceLineId === destinationLineId) {
    throw new (require('../../../core/errors/types').ValidationError)('finance.same_budget_line');
  }

  const [sourceLine, destLine] = await Promise.all([
    BudgetLine.findOne({ _id: sourceLineId, projectId }),
    BudgetLine.findOne({ _id: destinationLineId, projectId })
  ]);

  if (!sourceLine || !destLine) {
    throw new (require('../../../core/errors/types').NotFoundError)('finance.budget_line_not_found');
  }

  const budgetLines = await exports.getBudgetLines(projectId);
  const sourceLineStats = budgetLines.find(l => l._id.toString() === sourceLineId);
  
  if (!sourceLineStats) {
    throw new (require('../../../core/errors/types').NotFoundError)('finance.budget_line_not_found');
  }

  const currentAvailable = sourceLineStats.solde_disponible;

  let finalAmount = 0;
  if (transferMode === 'percentage') {
    const pct = parseFloat(percentage);
    if (isNaN(pct) || pct <= 0 || pct > 100) {
      throw new (require('../../../core/errors/types').ValidationError)('finance.invalid_percentage');
    }
    finalAmount = Math.round((currentAvailable * (pct / 100)) * 100) / 100;
  } else {
    finalAmount = parseFloat(reqAmount);
    if (isNaN(finalAmount) || finalAmount <= 0) {
      throw new (require('../../../core/errors/types').ValidationError)('finance.invalid_amount');
    }
  }

  if (finalAmount > currentAvailable || finalAmount <= 0) {
    throw new (require('../../../core/errors/types').ValidationError)('finance.transfer_exceeds_available');
  }

  // Deduct from source, add to destination
  sourceLine.budget_prevu = Math.max(0, Math.round((sourceLine.budget_prevu - finalAmount) * 100) / 100);
  destLine.budget_prevu = Math.round((destLine.budget_prevu + finalAmount) * 100) / 100;

  await Promise.all([
    sourceLine.save(),
    destLine.save()
  ]);



  // Save audit transfer log
  const transfer = await BudgetTransfer.create({
    projectId,
    sourceLineId,
    destinationLineId,
    amount: finalAmount,
    percentage: transferMode === 'percentage' ? parseFloat(percentage) : null,
    transferMode: transferMode || 'amount',
    reason: reason || '',
    createdBy: userId
  });

  return transfer;
};

exports.getBudgetTransfers = async (projectId) => {
  const query = projectId ? { projectId } : {};
  return await BudgetTransfer.find(query)
    .populate('sourceLineId', 'code intitule')
    .populate('destinationLineId', 'code intitule')
    .populate('createdBy', 'fullName email')
    .sort({ createdAt: -1 })
    .lean();
};

