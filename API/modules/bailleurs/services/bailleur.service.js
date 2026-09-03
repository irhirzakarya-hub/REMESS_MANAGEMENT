'use strict';

/**
 * bailleur Service
 * @module modules/Bailleurs/services/bailleur.service
 */

const bailleur = require('../models/bailleur');
const { ConflictError, NotFoundError } = require('../../../core/errors/types');
const Project = require('../../projects/models/Project'); // To get related projects

const bailleurService = {
  async createbailleur(data, userId) {
    return await bailleur.create({ ...data, createdBy: userId });
  },

  async getBailleurs(queryOptions = {}) {
    const filter = { is_deleted: false };
    const options = {
      ...queryOptions,
      populate: 'createdBy',
      sort: { nom: 1 }
    };
    return await bailleur.paginate(filter, options);
  },

  async getbailleurById(id) {
    const bailleur = await bailleur.findById(id)
      .populate('createdBy', 'fullName email')
      .lean();

    if (!bailleur) throw new NotFoundError('bailleur not found');

    // Fetch associated projects
    const projects = await Project.findNotDeleted({ beneficiaires: id })
      .select('nom statut date_debut date_fin budget_conventionne')
      .lean();

    return { ...bailleur, projects };
  },

  async updatebailleur(id, updateData) {
    const bailleur = await bailleur.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    })
      .lean();

    if (!bailleur) throw new NotFoundError('bailleur not found');
    return bailleur;
  },

  async deletebailleur(id, userId) {
    const bailleur = await bailleur.findById(id);
    if (!bailleur) throw new NotFoundError('bailleur not found');

    await bailleur.softDelete(userId);
    return true;
  },
};

module.exports = bailleurService;
