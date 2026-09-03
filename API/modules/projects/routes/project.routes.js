'use strict';

/**
 * Project Routes
 * @module modules/projects/project.routes
 */

const router = require('express').Router();
const ProjectController = require('../controllers/project.controller');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');
const { requireAnyPermission } = require('../../../core/middleware/role.middleware');
const { validateBody } = require('../../../core/middleware/validate.middleware');
const { projectSchema, updateProjectSchema } = require('../validations/project.validation');

router.use(authMiddleware());

router.route('/')
  .get(ProjectController.getProjects)
  .post(validateBody(projectSchema), requireAnyPermission('projects.create'), ProjectController.createProject);

router.route('/:id')
  .get(ProjectController.getProjectById)
  .put(validateBody(updateProjectSchema), requireAnyPermission('projects.update'), ProjectController.updateProject)
  .delete(requireAnyPermission('projects.delete'), ProjectController.deleteProject);

module.exports = router;
