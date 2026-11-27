'use strict';

/**
 * bailleur Routes
 * @module modules/Bailleurs/bailleur.routes
 */

const router = require('express').Router();
const bailleurController = require('../controllers/bailleur.controller');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');
const { requireAnyPermission } = require('../../../core/middleware/role.middleware');
const { validateBody } = require('../../../core/middleware/validate.middleware');
const { bailleurSchema, updatebailleurSchema } = require('../validations/bailleur.validation');

router.use(authMiddleware());

// GET — all authenticated users can read
router.get('/', bailleurController.getBailleurs);
router.get('/:id', bailleurController.getbailleurById);

// Write operations — require specific permissions
router.post('/', requireAnyPermission('bailleurs.create'), validateBody(bailleurSchema), bailleurController.createbailleur);
router.put('/:id', requireAnyPermission('bailleurs.update'), validateBody(updatebailleurSchema), bailleurController.updatebailleur);
router.delete('/:id', requireAnyPermission('bailleurs.delete'), bailleurController.deletebailleur);

module.exports = router;
