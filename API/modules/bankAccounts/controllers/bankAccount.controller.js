'use strict';

/**
 * Bank Account Controller
 * @module modules/bankAccounts/controllers/bankAccount.controller
 */

const BankAccountService = require('../services/bankAccount.service');
const { asyncHandler } = require('../../../core/middleware/async.middleware');
const logService = require('../../logs/services/log.service');

const BankAccountController = {
  createBankAccount: asyncHandler(async (req, res) => {
    const account = await BankAccountService.createBankAccount(req.body, req.user._id);
    await logService.logAction(req.user._id, 'BANK_ACCOUNTS', 'CREATE', account._id, { nom: account.nom, rib: account.rib });
    return res.sendCreated({ message: 'bankAccounts.created', data: account });
  }),

  getBankAccounts: asyncHandler(async (req, res) => {
    const accounts = await BankAccountService.getBankAccounts(req.query);
    return res.sendSuccess(accounts);
  }),

  getBankAccountById: asyncHandler(async (req, res) => {
    const account = await BankAccountService.getBankAccountById(req.params.id);
    return res.sendSuccess(account);
  }),

  updateBankAccount: asyncHandler(async (req, res) => {
    const account = await BankAccountService.updateBankAccount(req.params.id, req.body);
    await logService.logAction(req.user._id, 'BANK_ACCOUNTS', 'UPDATE', account._id, { nom: account.nom, rib: account.rib });
    return res.sendSuccess({ message: 'bankAccounts.updated', data: account });
  }),

  deleteBankAccount: asyncHandler(async (req, res) => {
    await BankAccountService.deleteBankAccount(req.params.id, req.user._id);
    await logService.logAction(req.user._id, 'BANK_ACCOUNTS', 'DELETE', req.params.id, {});
    return res.sendSuccess({ message: 'bankAccounts.deleted' });
  }),
};

module.exports = BankAccountController;
