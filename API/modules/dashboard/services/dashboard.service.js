'use strict';

/**
 * Dashboard Service
 * @module modules/dashboard/dashboard.service
 */

const Project = require('../../projects/models/Project');
const BudgetLine = require('../../finance/models/BudgetLine');
const JournalOperation = require('../../finance/models/JournalOperation');
const User = require('../../users/models/User');

const DashboardService = {
  async getDashboardStats() {
    const [totalProjects, totalUsers, totalOperations, projects] = await Promise.all([
      Project.countNotDeleted(),
      User.countDocuments({ is_deleted: { $ne: true } }),
      JournalOperation.countDocuments({ statut: 'valide' }),
      Project.findNotDeleted().lean(),
    ]);

    const activeProjectIds = projects.map((p) => p._id);

    const [budgetAgg, operationsAgg, recentOperations] = await Promise.all([
      BudgetLine.aggregate([
        { $match: { projectId: { $in: activeProjectIds } } },
        { $group: { _id: '$projectId', totalBudget: { $sum: '$budget_prevu' } } },
      ]),
      JournalOperation.aggregate([
        { $match: { statut: 'valide', projectId: { $in: activeProjectIds } } },
        { $group: { _id: '$projectId', totalDebit: { $sum: '$debit' }, totalCredit: { $sum: '$credit' } } },
      ]),
      JournalOperation.find({ statut: 'valide', projectId: { $in: activeProjectIds } })
        .sort({ created_at: -1 })
        .limit(5)
        .populate('projectId', 'nom')
        .populate({
          path: 'ligne_budgetaire_id',
          populate: { path: 'categoryId', select: 'name' },
        })
        .lean(),
    ]);

    const budgetMap = {};
    let globalBudget = 0;
    budgetAgg.forEach((b) => {
      budgetMap[b._id.toString()] = b.totalBudget;
      globalBudget += b.totalBudget;
    });

    const opsMap = {};
    let globalExpenses = 0;
    let globalCredit = 0;
    operationsAgg.forEach((op) => {
      opsMap[op._id.toString()] = { debit: op.totalDebit, credit: op.totalCredit };
      globalExpenses += op.totalDebit;
      globalCredit += op.totalCredit;
    });

    const projectStats = projects.map((p) => {
      const pId = p._id.toString();
      const pBudget = budgetMap[pId] || 0;
      const pExpenses = opsMap[pId]?.debit || 0;
      const pCredit = opsMap[pId]?.credit || 0;
      const pDispo = pBudget + pCredit;
      
      return {
        id: p._id,
        nom: p.nom,
        budget: pBudget,
        expenses: pExpenses,
        taux_execution: pDispo > 0 ? Math.round((pExpenses / pDispo) * 1000) / 10 : 0,
      };
    }).sort((a, b) => b.budget - a.budget).slice(0, 5);

    return {
      counts: {
        projects: totalProjects,
        users: totalUsers,
        operations: totalOperations,
      },
      financials: {
        global_budget: globalBudget,
        global_expenses: globalExpenses,
        global_credit: globalCredit,
        global_balance: (globalBudget + globalCredit) - globalExpenses,
        global_execution_rate: (globalBudget + globalCredit) > 0 ? Math.round((globalExpenses / (globalBudget + globalCredit)) * 1000) / 10 : 0,
      },
      recentOperations,
      topProjects: projectStats,
    };
  },
};

module.exports = DashboardService;
