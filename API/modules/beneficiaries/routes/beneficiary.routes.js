'use strict';

/**
 * beneficiary Routes
 * @module modules/beneficiaries/beneficiary.routes
 */

const router = require('express').Router();
const beneficiaryController = require('../controllers/beneficiary.controller');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');
const { requireRole } = require('../../../core/middleware/role.middleware');
const { validateBody } = require('../../../core/middleware/validate.middleware');
const { beneficiarieschema, updatebeneficiarieschema } = require('../validations/beneficiary.validation');

router.use(authMiddleware());

// Only Owner and Admin can manage beneficiaries
router.use(requireRole('owner', 'admin'));

router.route('/')
  .get(beneficiaryController.getbeneficiaries)
  .post(validateBody(beneficiarieschema), beneficiaryController.createbeneficiary);

router.route('/:id')
  .get(beneficiaryController.getbeneficiaryById)
  .put(validateBody(updatebeneficiarieschema), beneficiaryController.updatebeneficiary)
  .delete(beneficiaryController.deletebeneficiary);

module.exports = router;
