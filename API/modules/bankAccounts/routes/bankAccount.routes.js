'use strict';

/**
 * Bank Account Routes
 * @module modules/bankAccounts/bankAccount.routes
 */

const router = require('express').Router();
const BankAccountController = require('../controllers/bankAccount.controller');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');
const { requireRole } = require('../../../core/middleware/role.middleware');
const { validateBody } = require('../../../core/middleware/validate.middleware');
const { bankAccountSchema, updateBankAccountSchema } = require('../validations/bankAccount.validation');

router.use(authMiddleware());

// Only Owner and Admin can manage bank accounts
router.use(requireRole('owner', 'admin'));

router.route('/')
  .get(BankAccountController.getBankAccounts)
  .post(validateBody(bankAccountSchema), BankAccountController.createBankAccount);

router.route('/:id')
  .get(BankAccountController.getBankAccountById)
  .put(validateBody(updateBankAccountSchema), BankAccountController.updateBankAccount)
  .delete(BankAccountController.deleteBankAccount);

module.exports = router;
