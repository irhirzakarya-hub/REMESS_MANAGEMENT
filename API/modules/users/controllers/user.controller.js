'use strict';

/**
 * User Controller
 * @module modules/users/user.controller
 */

const UserService = require('../services/user.service');
const { asyncHandler } = require('../../../core/middleware/async.middleware');

const UserController = {
  getUsers: asyncHandler(async (req, res) => {
    const users = await UserService.getUsers();
    return res.sendSuccess(users);
  }),

  createUser: asyncHandler(async (req, res) => {
    const user = await UserService.createUser(req.body, req.user._id);
    return res.sendCreated({ message: 'User created successfully', data: user });
  }),

  updateUser: asyncHandler(async (req, res) => {
    const user = await UserService.updateUser(req.params.id, req.body, req.user._id);
    return res.sendSuccess({ message: 'User updated successfully', data: user });
  }),

  toggleUserStatus: asyncHandler(async (req, res) => {
    const user = await UserService.toggleUserStatus(req.params.id, req.user._id);
    return res.sendSuccess({ message: 'User status updated', data: user });
  }),

  deleteUser: asyncHandler(async (req, res) => {
    await UserService.deleteUser(req.params.id, req.user._id);
    return res.sendSuccess({ message: 'User deleted successfully' });
  }),
};

module.exports = UserController;
