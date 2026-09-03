'use strict';

/**
 * beneficiary Controller
 * @module modules/beneficiaries/controllers/beneficiary.controller
 */

const beneficiarieservice = require('../services/beneficiary.service');
const { asyncHandler } = require('../../../core/middleware/async.middleware');
const logService = require('../../logs/services/log.service');

const beneficiaryController = {
  createbeneficiary: asyncHandler(async (req, res) => {
    const beneficiary = await beneficiarieservice.createbeneficiary(req.body, req.user._id);
    await logService.logAction(req.user._id, 'beneficiaries', 'CREATE', beneficiary._id, { nom: beneficiary.nom });
    return res.sendCreated({ message: 'beneficiaries.created', data: beneficiary });
  }),

  getbeneficiaries: asyncHandler(async (req, res) => {
    const beneficiaries = await beneficiarieservice.getbeneficiaries(req.query);
    return res.sendSuccess(beneficiaries);
  }),

  getbeneficiaryById: asyncHandler(async (req, res) => {
    const beneficiary = await beneficiarieservice.getbeneficiaryById(req.params.id);
    return res.sendSuccess(beneficiary);
  }),

  updatebeneficiary: asyncHandler(async (req, res) => {
    const beneficiary = await beneficiarieservice.updatebeneficiary(req.params.id, req.body);
    await logService.logAction(req.user._id, 'beneficiaries', 'UPDATE', beneficiary._id, { nom: beneficiary.nom });
    return res.sendSuccess({ message: 'beneficiaries.updated', data: beneficiary });
  }),

  deletebeneficiary: asyncHandler(async (req, res) => {
    await beneficiarieservice.deletebeneficiary(req.params.id, req.user._id);
    await logService.logAction(req.user._id, 'beneficiaries', 'DELETE', req.params.id, {});
    return res.sendSuccess({ message: 'beneficiaries.deleted' });
  }),
};

module.exports = beneficiaryController;
