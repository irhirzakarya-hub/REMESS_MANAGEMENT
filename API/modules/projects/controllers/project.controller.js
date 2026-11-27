'use strict';

/**
 * Project Controller
 * @module modules/projects/project.controller
 */

const ProjectService = require('../services/project.service');
const { asyncHandler } = require('../../../core/middleware/async.middleware');

const ProjectController = {
  createProject: asyncHandler(async (req, res) => {
    const project = await ProjectService.createProject(req.body, req.user._id);
    return res.sendCreated({ message: 'Project created successfully', data: project });
  }),

  getProjects: asyncHandler(async (req, res) => {
    const projects = await ProjectService.getProjects(req.query, req.user);
    return res.sendSuccess(projects);
  }),

  getProjectById: asyncHandler(async (req, res) => {
    const project = await ProjectService.getProjectById(req.params.id, req.user);
    return res.sendSuccess(project);
  }),

  updateProject: asyncHandler(async (req, res) => {
    const project = await ProjectService.updateProject(req.params.id, req.body, req.user._id);
    return res.sendSuccess({ message: 'Project updated successfully', data: project });
  }),

  deleteProject: asyncHandler(async (req, res) => {
    await ProjectService.deleteProject(req.params.id, req.user._id);
    return res.sendSuccess({ message: 'Project deleted successfully' });
  }),
};

module.exports = ProjectController;
