'use strict';

/**
 * Bank Account Service
 * @module modules/bankAccounts/services/bankAccount.service
 */

const BankAccount = require('../models/BankAccount');
const Project = require('../../projects/models/Project');
const JournalOperation = require('../../finance/models/JournalOperation');
const { ConflictError, NotFoundError } = require('../../../core/errors/types');

const BankAccountService = {
  async createBankAccount(data, userId) {
    try {
      return await BankAccount.create({ ...data, createdBy: userId });
    } catch (err) {
      if (err.code === 11000) {
        throw new ConflictError('Bank account with this RIB already exists', 'rib');
      }
      throw err;
    }
  },

  async getBankAccounts(queryOptions = {}) {
    const filter = { is_deleted: false };
    const options = {
      ...queryOptions,
      populate: [
        { path: 'createdBy', select: 'fullName email' }
      ]
    };
    const paginatedResult = await BankAccount.paginate(filter, options);

    // Calculate actual balance for each account dynamically
    const accountIds = paginatedResult.docs.map(a => a._id);
    
    // Find all projects linked to these accounts
    const projects = await Project.findNotDeleted({ bankAccount: { $in: accountIds } })
      .select('nom bankAccount statut budget_conventionne')
      .lean();

    const projectIds = projects.map(p => p._id);

    // Sum operations for these projects where journalType='BANQUE'
    const operationsSummary = await JournalOperation.aggregate([
      { $match: { projectId: { $in: projectIds }, journalType: 'BANQUE', statut: 'valide' } },
      {
        $group: {
          _id: '$projectId',
          totalIncomes: { $sum: '$credit' },
          totalExpenses: { $sum: '$debit' },
        },
      },
    ]);

    // Map project operations back to accounts
    paginatedResult.docs = paginatedResult.docs.map(acc => {
      const account = acc.toObject ? acc.toObject() : acc;
      let totalCredit = 0;
      let totalDebit = 0;

      // Find projects linked to this specific account
      const linkedProjects = projects.filter(p => p.bankAccount && p.bankAccount.toString() === account._id.toString());
      
      const enrichedLinkedProjects = linkedProjects.map(lp => {
        const opSum = operationsSummary.find(os => os._id.toString() === lp._id.toString());
        const incomes = opSum ? (opSum.totalIncomes || 0) : 0;
        const expenses = opSum ? (opSum.totalExpenses || 0) : 0;
        
        totalCredit += incomes;
        totalDebit += expenses;

        return {
          _id: lp._id,
          nom: lp.nom,
          statut: lp.statut,
          budget_conventionne: lp.budget_conventionne,
          totalIncomes: incomes,
          totalExpenses: expenses,
          soldeRestant: (lp.budget_conventionne || 0) - incomes + expenses
        };
      });

      const solde_actuel = (account.solde_initial || 0) + totalCredit - totalDebit;

      return {
        ...account,
        solde_actuel,
        totalCredit,
        totalDebit,
        linkedProjects: enrichedLinkedProjects,
      };
    });

    return paginatedResult;
  },

  async getBankAccountById(id) {
    const account = await BankAccount.findById(id)
      .populate('createdBy', 'fullName email')
      .lean();

    if (!account) throw new NotFoundError('Bank account not found');

    // Find linked projects
    const projects = await Project.findNotDeleted({ bankAccount: id })
      .select('nom statut date_debut date_fin budget_conventionne')
      .lean();
    
    const projectIds = projects.map(p => p._id);

    // Sum operations
    const operationsSummary = await JournalOperation.aggregate([
      { $match: { projectId: { $in: projectIds }, journalType: 'BANQUE', statut: 'valide' } },
      {
        $group: {
          _id: null,
          totalIncomes: { $sum: '$credit' },
          totalExpenses: { $sum: '$debit' },
        },
      },
    ]);

    const totalCredit = operationsSummary.length > 0 ? operationsSummary[0].totalIncomes : 0;
    const totalDebit = operationsSummary.length > 0 ? operationsSummary[0].totalExpenses : 0;
    
    const solde_actuel = (account.solde_initial || 0) + totalCredit - totalDebit;

    return { ...account, solde_actuel, projects };
  },

  async updateBankAccount(id, updateData) {
    try {
      const account = await BankAccount.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      }).lean();

      if (!account) throw new NotFoundError('Bank account not found');
      return account;
    } catch (err) {
      if (err.code === 11000) {
        throw new ConflictError('Bank account with this RIB already exists', 'rib');
      }
      throw err;
    }
  },

  async deleteBankAccount(id, userId) {
    const account = await BankAccount.findById(id);
    if (!account) throw new NotFoundError('Bank account not found');

    await account.softDelete(userId);
    return true;
  },
};

module.exports = BankAccountService;
