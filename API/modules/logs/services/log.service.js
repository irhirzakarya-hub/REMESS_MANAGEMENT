'use strict';

/**
 * Log Service
 * @module modules/logs/log.service
 */

const ActionLog = require('../models/ActionLog');

const LogService = {
  async getLogs(filters = {}, pagination = { page: 1, limit: 50 }) {
    const query = {};
    
    if (filters.userId) query.user = filters.userId;
    if (filters.module) query.module = filters.module;
    if (filters.action) query.action = filters.action;
    if (filters.projectId) query.project = filters.projectId;

    const page = parseInt(pagination.page, 10) || 1;
    const limit = parseInt(pagination.limit, 10) || 50;
    const skip = (page - 1) * limit;

    const logs = await ActionLog.find(query)
      .populate('user', 'fullName role email')
      .populate('project', 'nom')
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await ActionLog.countDocuments(query);

    return {
      data: logs,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async logAction(userId, moduleName, action, targetId = null, details = {}, oldState = null, newState = null) {
    try {
      if (!userId) return null;
      
      let changes = null;
      if (oldState || newState) {
        changes = { old: oldState, new: newState };
      }

      return await ActionLog.create({
        user: userId,
        module: moduleName,
        action: action,
        targetId: targetId,
        details: details,
        changes: changes,
        // Extract project ID if provided in details
        project: details.projectId || null
      });
    } catch (err) {
      console.error('[LogService] Failed to create action log:', err);
      return null;
    }
  }
};

module.exports = LogService;
