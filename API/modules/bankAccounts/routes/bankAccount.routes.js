'use strict';

/**
 * Bank Account Routes
 * @module modules/bankAccounts/bankAccount.routes
 */

const router = require('express').Router();
const BankAccountController = require('../controllers/bankAccount.controller');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');
const { requireAnyPermission } = require('../../../core/middleware/role.middleware');
const { validateBody } = require('../../../core/middleware/validate.middleware');
const { bankAccountSchema, updateBankAccountSchema } = require('../validations/bankAccount.validation');

router.use(authMiddleware());

// GET — all authenticated users can read
router.get('/', BankAccountController.getBankAccounts);
router.get('/:id', BankAccountController.getBankAccountById);

// Write operations — require specific permissions
router.post('/', requireAnyPermission('bankAccounts.create'), validateBody(bankAccountSchema), BankAccountController.createBankAccount);
router.put('/:id', requireAnyPermission('bankAccounts.update'), validateBody(updateBankAccountSchema), BankAccountController.updateBankAccount);
router.delete('/:id', requireAnyPermission('bankAccounts.delete'), BankAccountController.deleteBankAccount);

module.exports = router;
