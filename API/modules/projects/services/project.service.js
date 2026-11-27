'use strict';

/**
 * Project Service
 * @module modules/projects/project.service
 */

const Project = require('../models/Project');
const JournalOperation = require('../../finance/models/JournalOperation');
const ActionLog = require('../../logs/models/ActionLog');
const { NotFoundError } = require('../../../core/errors/types');

const ProjectService = {
  async createProject(data, userId) {
    let soldeInitialDuCompte = 0;
    if (data.bankAccount) {
      const BankAccount = require('../../bankAccounts/models/BankAccount');
      const bankAccount = await BankAccount.findById(data.bankAccount).lean();
      
      if (bankAccount) {
        let currentBalance = bankAccount.solde_initial || 0;
        
        const sharedProjects = await Project.findNotDeleted({ bankAccount: bankAccount._id }, { _id: 1 }).lean();
        const sharedProjectIds = sharedProjects.map(p => p._id);
          
        if (sharedProjectIds.length > 0) {
          const opsSummary = await JournalOperation.aggregate([
            { $match: { projectId: { $in: sharedProjectIds }, journalType: 'BANQUE', statut: 'valide' } },
            { $group: { _id: null, totalCredit: { $sum: '$credit' }, totalDebit: { $sum: '$debit' } } }
          ]);
          const totalCredit = opsSummary[0]?.totalCredit || 0;
          const totalDebit = opsSummary[0]?.totalDebit || 0;
          currentBalance += (totalCredit - totalDebit);
        }
        
        soldeInitialDuCompte = currentBalance;
      }
    }
    
    const projectData = { ...data, solde_initial_du_compte: soldeInitialDuCompte, createdBy: userId };
    const project = await Project.create(projectData);

    await ActionLog.create({
      user: userId,
      module: 'PROJECTS',
      action: 'CREATE',
      targetId: project._id,
      details: { nom: project.nom, budget_conventionne: project.budget_conventionne },
    });

    return project;
  },

  async getProjects(queryOptions = {}, user = null) {
    const filter = { is_deleted: false };
    
    if (user && user.role !== 'owner' && !user.hasFullProjectAccess) {
      const allowedProjects = user.allowedProjects || [];
      filter._id = { $in: allowedProjects };
    }

    const options = {
      ...queryOptions,
      populate: [
        { path: 'createdBy', select: 'fullName email phone role' },
        { path: 'beneficiaires', select: 'nom type' },
        { path: 'bankAccount', select: 'nom banque rib solde_actuel devise' }
      ]
    };
    const paginatedResult = await Project.paginate(filter, options);

    const projectIds = paginatedResult.docs.map((p) => p._id);

    const operationsSummary = await JournalOperation.aggregate([
      { $match: { projectId: { $in: projectIds }, statut: 'valide' } },
      {
        $group: {
          _id: '$projectId',
          totalIncomes: { $sum: '$credit' },
          totalExpenses: { $sum: '$debit' },
        },
      },
    ]);

    const summaryMap = {};
    operationsSummary.forEach((sum) => {
      summaryMap[sum._id.toString()] = {
        totalIncomes: sum.totalIncomes || 0,
        totalExpenses: sum.totalExpenses || 0,
        soldeRestant: (sum.totalIncomes || 0) - (sum.totalExpenses || 0),
      };
    });

    paginatedResult.docs = paginatedResult.docs.map(proj => {
      const p = proj.toObject ? proj.toObject() : proj;
      const summary = summaryMap[p._id.toString()] || { totalIncomes: 0, totalExpenses: 0, soldeRestant: 0 };

      const budget = p.budget_conventionne || 0;
      let totalBankBalance = 0;
      if (p.bankAccount) {
        totalBankBalance = p.bankAccount.solde_actuel || 0;
      }
      p.soldeRestantBank = budget - totalBankBalance;

      return {
        ...p,
        totalIncomes: summary.totalIncomes,
        totalExpenses: summary.totalExpenses,
        soldeRestant: summary.soldeRestant,
      };
    });

    return paginatedResult;
  },

  async getProjectById(id, user = null) {
    if (user && user.role !== 'owner' && !user.hasFullProjectAccess) {
      const allowedProjects = user.allowedProjects || [];
      const allowedStr = allowedProjects.map(p => p.toString());
      if (!allowedStr.includes(id.toString())) {
        throw new require('../../../core/errors/types').ForbiddenError('Access denied to this project');
      }
    }

    const project = await Project.findById(id)
      .populate('createdBy', 'fullName email phone role')
      .populate('beneficiaires', 'nom type email telephone')
      .populate('bankAccount', 'nom banque rib devise solde_initial')
      .lean();

    if (!project) throw new NotFoundError('Project not found');

    // [Option A] Compute solde_actuel dynamically from ALL projects sharing this bank account
    if (project.bankAccount) {
      const JournalOperation = require('../../finance/models/JournalOperation');

      // 1) Get ALL non-deleted projects linked to this bank account
      const sharedProjects = await Project
        .findNotDeleted({ bankAccount: project.bankAccount._id }, { _id: 1, statut: 1 })
        .lean();
      
      const sharedProjectIds = sharedProjects.map(d => d._id);

      // 1.5) Calculate rollover from OTHER closed/suspended projects
      const closedProjectsIds = sharedProjects
        .filter(p => p._id.toString() !== project._id.toString() && ['clôturé', 'suspendu'].includes(p.statut))
        .map(p => p._id);
        
      let rolloverAmount = 0;
      if (closedProjectsIds.length > 0) {
        const closedOpsSummary = await JournalOperation.aggregate([
          { $match: { projectId: { $in: closedProjectsIds }, journalType: 'BANQUE', statut: 'valide' } },
          { $group: { _id: null, totalCredit: { $sum: '$credit' }, totalDebit: { $sum: '$debit' } } }
        ]);
        const closedCredit = closedOpsSummary[0]?.totalCredit || 0;
        const closedDebit = closedOpsSummary[0]?.totalDebit || 0;
        rolloverAmount = closedCredit - closedDebit;
      }
      
      project.bankAccount.solde_initial_calcule = (project.bankAccount.solde_initial || 0) + rolloverAmount;

      // 2) Sum BANQUE ops across ALL linked projects → true current balance
      const allOpsSummary = await JournalOperation.aggregate([
        { $match: { projectId: { $in: sharedProjectIds }, journalType: 'BANQUE', statut: 'valide' } },
        { $group: { _id: null, totalCredit: { $sum: '$credit' }, totalDebit: { $sum: '$debit' } } }
      ]);
      const totalCreditAll = allOpsSummary[0]?.totalCredit || 0;
      const totalDebitAll  = allOpsSummary[0]?.totalDebit  || 0;

      // solde_actuel = solde_initial (from DB) + all BANQUE movements
      project.bankAccount.solde_actuel =
        (project.bankAccount.solde_initial || 0) + totalCreditAll - totalDebitAll;
    }

    return project;
  },

  async updateProject(id, updateData, userId) {
    const oldProject = await Project.findById(id).lean();
    if (!oldProject) throw new NotFoundError('Project not found');

    const project = await Project.findByIdAndUpdate(id, updateData, { new: true, runValidators: true }).lean();

    await ActionLog.create({
      user: userId,
      module: 'PROJECTS',
      action: 'UPDATE',
      targetId: project._id,
      details: { nom: project.nom },
      changes: [{ field: 'project', old: oldProject, new: project }],
    });

    return project;
  },

  async deleteProject(id, userId) {
    const project = await Project.findById(id);
    if (!project) throw new NotFoundError('Project not found');

    await project.softDelete(userId);

    await ActionLog.create({
      user: userId,
      module: 'PROJECTS',
      action: 'DELETE',
      targetId: id,
      details: { nom: project.nom },
    });

    return true;
  },
};

module.exports = ProjectService;
