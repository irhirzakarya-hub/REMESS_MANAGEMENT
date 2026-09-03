'use strict';

/**
 * bailleur Controller
 * @module modules/Bailleurs/controllers/bailleur.controller
 */

const bailleurService = require('../services/bailleur.service');
const { asyncHandler } = require('../../../core/middleware/async.middleware');
const logService = require('../../logs/services/log.service');

const bailleurController = {
  createbailleur: asyncHandler(async (req, res) => {
    const bailleur = await bailleurService.createbailleur(req.body, req.user._id);
    await logService.logAction(req.user._id, 'BailleurS', 'CREATE', bailleur._id, { nom: bailleur.nom });
    return res.sendCreated({ message: 'Bailleurs.created', data: bailleur });
  }),

  getBailleurs: asyncHandler(async (req, res) => {
    const Bailleurs = await bailleurService.getBailleurs(req.query);
    return res.sendSuccess(Bailleurs);
  }),

  getbailleurById: asyncHandler(async (req, res) => {
    const bailleur = await bailleurService.getbailleurById(req.params.id);
    return res.sendSuccess(bailleur);
  }),

  updatebailleur: asyncHandler(async (req, res) => {
    const bailleur = await bailleurService.updatebailleur(req.params.id, req.body);
    await logService.logAction(req.user._id, 'BailleurS', 'UPDATE', bailleur._id, { nom: bailleur.nom });
    return res.sendSuccess({ message: 'Bailleurs.updated', data: bailleur });
  }),

  deletebailleur: asyncHandler(async (req, res) => {
    await bailleurService.deletebailleur(req.params.id, req.user._id);
    await logService.logAction(req.user._id, 'BailleurS', 'DELETE', req.params.id, {});
    return res.sendSuccess({ message: 'Bailleurs.deleted' });
  }),
};

module.exports = bailleurController;
