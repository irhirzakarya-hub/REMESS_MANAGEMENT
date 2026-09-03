'use strict';

/**
 * bailleur Routes
 * @module modules/Bailleurs/bailleur.routes
 */

const router = require('express').Router();
const bailleurController = require('../controllers/bailleur.controller');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');
const { requireRole } = require('../../../core/middleware/role.middleware');
const { validateBody } = require('../../../core/middleware/validate.middleware');
const { bailleurSchema, updatebailleurSchema } = require('../validations/bailleur.validation');

router.use(authMiddleware());

// Only Owner and Admin can manage Bailleurs
router.use(requireRole('owner', 'admin'));

router.route('/')
  .get(bailleurController.getBailleurs)
  .post(validateBody(bailleurSchema), bailleurController.createbailleur);

router.route('/:id')
  .get(bailleurController.getbailleurById)
  .put(validateBody(updatebailleurSchema), bailleurController.updatebailleur)
  .delete(bailleurController.deletebailleur);

module.exports = router;
