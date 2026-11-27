'use strict';

/**
 * User Service
 * Business logic for user management (Admin only).
 *
 * @module modules/users/user.service
 */

const User = require('../models/User');
const AuthCredential = require('../../auth/models/AuthCredential');
const ActionLog = require('../../logs/models/ActionLog');
const { ConflictError, NotFoundError, ForbiddenError } = require('../../../core/errors/types');

const UserService = {
  async getUsers() {
    return User.find().sort({ created_at: -1 }).lean();
  },

  async createUser(data, adminId) {
    const { fullName, email, password, phone, role, status, description, permissions, hasFullProjectAccess, allowedProjects } = data;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new ConflictError('User with this email already exists', 'email');
    }

    const user = await User.create({
      fullName,
      email,
      phone,
      role,
      status,
      description,
      permissions,
      hasFullProjectAccess: hasFullProjectAccess !== undefined ? hasFullProjectAccess : true,
      allowedProjects: allowedProjects || [],
    });

    const credential = new AuthCredential({ user: user._id, provider: 'local' });
    await credential.setPassword(password);

    await ActionLog.create({
      user: adminId,
      module: 'USERS',
      action: 'CREATE',
      targetId: user._id,
      details: { email: user.email, role: user.role, fullName: user.fullName },
    });

    return user;
  },

  async updateUser(id, data, adminId) {
    const user = await User.findById(id);
    if (!user) throw new NotFoundError('User not found');

    if (adminId === id && data.status === 'blocked') {
      throw new ForbiddenError('You cannot block your own account');
    }

    const oldData = user.toObject();

    if (data.fullName !== undefined) user.fullName = data.fullName;
    if (data.phone !== undefined) user.phone = data.phone;
    if (data.role !== undefined) user.role = data.role;
    if (data.status !== undefined) user.status = data.status;
    if (data.description !== undefined) user.description = data.description;
    if (data.permissions !== undefined) user.permissions = data.permissions;
    if (data.hasFullProjectAccess !== undefined) user.hasFullProjectAccess = data.hasFullProjectAccess;
    if (data.allowedProjects !== undefined) user.allowedProjects = data.allowedProjects;

    await user.save();

    if (data.password && data.password.trim().length > 0) {
      const credential = await AuthCredential.findOne({ user: user._id });
      if (credential) {
        await credential.setPassword(data.password);
      } else {
        const newCredential = new AuthCredential({ user: user._id, provider: 'local' });
        await newCredential.setPassword(data.password);
      }
    }

    await ActionLog.create({
      user: adminId,
      module: 'USERS',
      action: 'UPDATE',
      targetId: user._id,
      details: { email: user.email, fullName: user.fullName },
      changes: [{ field: 'profile', old: oldData, new: user.toObject() }],
    });

    return user;
  },

  async toggleUserStatus(id, adminId) {
    if (adminId === id) {
      throw new ForbiddenError('You cannot block your own account');
    }

    const user = await User.findById(id);
    if (!user) throw new NotFoundError('User not found');

    const oldStatus = user.status;
    user.status = user.status === 'blocked' ? 'active' : 'blocked';
    await user.save();

    await ActionLog.create({
      user: adminId,
      module: 'USERS',
      action: 'UPDATE',
      targetId: user._id,
      details: { email: user.email, status: user.status, fullName: user.fullName },
      changes: [{ field: 'status', old: oldStatus, new: user.status }],
    });

    return user;
  },

  async deleteUser(id, adminId) {
    if (adminId === id) {
      throw new ForbiddenError('You cannot delete your own account');
    }

    const user = await User.findById(id);
    if (!user) throw new NotFoundError('User not found');

    // Hard delete user from DB
    await User.findByIdAndDelete(id);
    
    // Hard delete credentials
    await AuthCredential.deleteOne({ user: id });

    await ActionLog.create({
      user: adminId,
      module: 'USERS',
      action: 'DELETE',
      targetId: id,
      details: { email: user.email, fullName: user.fullName },
    });

    return true;
  },
};

module.exports = UserService;
