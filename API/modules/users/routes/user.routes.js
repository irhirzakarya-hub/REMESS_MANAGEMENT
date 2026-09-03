'use strict';

/**
 * User Routes
 * @module modules/users/user.routes
 */

const router = require('express').Router();
const UserController = require('../controllers/user.controller');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');
const { requireRole } = require('../../../core/middleware/role.middleware');
const { validateBody } = require('../../../core/middleware/validate.middleware');
const { createUserSchema, updateUserSchema } = require('../validations/user.validation');

// All user management routes require 'owner' role
router.use(authMiddleware());
router.use(requireRole('owner'));

router.route('/')
  .get(UserController.getUsers)
  .post(validateBody(createUserSchema), UserController.createUser);

router.route('/:id')
  .put(validateBody(updateUserSchema), UserController.updateUser)
  .delete(UserController.deleteUser);

router.put('/:id/status', UserController.toggleUserStatus);

module.exports = router;
