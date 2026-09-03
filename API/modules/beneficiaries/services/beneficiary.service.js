'use strict';

/**
 * beneficiary Service
 * @module modules/beneficiaries/services/beneficiary.service
 */

const Beneficiary = require('../models/Beneficiary');
const { ConflictError, NotFoundError } = require('../../../core/errors/types');
const Project = require('../../projects/models/Project'); // To get related projects

const beneficiarieservice = {
  async createbeneficiary(data, userId) {
    return await Beneficiary.create({ ...data, createdBy: userId });
  },

  async getbeneficiaries(queryOptions = {}) {
    const filter = { is_deleted: false };
    const options = {
      ...queryOptions,
      populate: 'createdBy',
      sort: { nom: 1 }
    };
    return await Beneficiary.paginate(filter, options);
  },

  async getbeneficiaryById(id) {
    const beneficiary = await Beneficiary.findById(id)
      .populate('createdBy', 'fullName email')
      .lean();

    if (!beneficiary) throw new NotFoundError('beneficiary not found');

    // Fetch associated projects
    const projects = await Project.findNotDeleted({ beneficiaires: id })
      .select('nom statut date_debut date_fin budget_conventionne')
      .lean();

    return { ...beneficiary, projects };
  },

  async updatebeneficiary(id, updateData) {
    const beneficiary = await Beneficiary.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    })
      .lean();

    if (!beneficiary) throw new NotFoundError('beneficiary not found');
    return beneficiary;
  },

  async deletebeneficiary(id, userId) {
    const beneficiary = await Beneficiary.findById(id);
    if (!beneficiary) throw new NotFoundError('beneficiary not found');

    await beneficiary.softDelete(userId);
    return true;
  },
};

module.exports = beneficiarieservice;
