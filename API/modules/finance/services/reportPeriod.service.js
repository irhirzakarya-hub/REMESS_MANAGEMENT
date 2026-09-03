const ReportPeriod = require('../models/ReportPeriod');
const Project = require('../../projects/models/Project');

exports.createReportPeriod = async (periodData) => {
  return await ReportPeriod.create(periodData);
};

exports.getReportPeriodsByProject = async (projectId) => {
  return await ReportPeriod.find({ projectId })
    .sort({ startDate: 1 })
    .lean();
};

exports.updateReportPeriod = async (id, updateData) => {
  const period = await ReportPeriod.findByIdAndUpdate(id, updateData, { new: true, runValidators: true }).lean();
  if (!period) throw require('../../../core/errors/types').notFound('finance.not_found');
  return period;
};

exports.deleteReportPeriod = async (id) => {
  const period = await ReportPeriod.findByIdAndDelete(id).lean();
  if (!period) throw require('../../../core/errors/types').notFound('finance.not_found');
  return period;
};
