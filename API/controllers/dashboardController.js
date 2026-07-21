const Project = require('../models/Project');
const BudgetLine = require('../models/BudgetLine');
const JournalOperation = require('../models/JournalOperation');
const User = require('../models/User');

exports.getDashboardStats = async (req, res, next) => {
  try {
    // 1. Basic counts
    const totalProjects = await Project.countDocuments({ isDeleted: false });
    const totalUsers = await User.countDocuments();
    const totalOperations = await JournalOperation.countDocuments({ statut: 'valide' });

    // Fetch active projects first
    const projects = await Project.find({ isDeleted: false }).lean();
    const activeProjectIds = projects.map(p => p._id.toString());

    // 2. Global Financials
    const budgetLines = await BudgetLine.find({ projectId: { $in: activeProjectIds } }).lean();
    const operations = await JournalOperation.find({ statut: 'valide', projectId: { $in: activeProjectIds } }).lean();

    const globalBudget = budgetLines.reduce((sum, bl) => sum + (bl.budget_prevu || 0), 0);
    const globalExpenses = operations.reduce((sum, op) => sum + (op.debit || 0), 0);
    const globalCredit = operations.reduce((sum, op) => sum + (op.credit || 0), 0);

    // 3. Recent 5 operations
    const recentOperations = await JournalOperation.find({ statut: 'valide', projectId: { $in: activeProjectIds } })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('projectId', 'nom')
      .populate({
        path: 'ligne_budgetaire_id',
        populate: { path: 'categoryId', select: 'name' }
      })
      .lean();

    // 4. Project Breakdown
    const projectStats = projects.map(p => {
      const pId = p._id.toString();
      const pBudget = budgetLines.filter(bl => bl.projectId.toString() === pId).reduce((s, b) => s + (b.budget_prevu || 0), 0);
      const pExpenses = operations.filter(op => op.projectId.toString() === pId).reduce((s, o) => s + (o.debit || 0), 0);
      const pCredit = operations.filter(op => op.projectId.toString() === pId).reduce((s, o) => s + (o.credit || 0), 0);
      const pDispo = pBudget + pCredit;
      return {
        id: p._id,
        nom: p.nom,
        budget: pBudget,
        expenses: pExpenses,
        taux_execution: pDispo > 0 ? Math.round((pExpenses / pDispo) * 1000) / 10 : 0
      };
    }).sort((a, b) => b.budget - a.budget).slice(0, 5); // top 5 by budget

    return res.status(200).json({
      success: true,
      data: {
        counts: {
          projects: totalProjects,
          users: totalUsers,
          operations: totalOperations
        },
        financials: {
          global_budget: globalBudget,
          global_expenses: globalExpenses,
          global_credit: globalCredit,
          global_balance: (globalBudget + globalCredit) - globalExpenses,
          global_execution_rate: (globalBudget + globalCredit) > 0 ? Math.round((globalExpenses / (globalBudget + globalCredit)) * 1000) / 10 : 0
        },
        recentOperations,
        topProjects: projectStats
      }
    });

  } catch (error) {
    next(error);
  }
};
