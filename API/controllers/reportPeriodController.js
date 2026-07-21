const ReportPeriod = require('../models/ReportPeriod');

exports.createReportPeriod = async (req, res, next) => {
  try {
    const periodData = { ...req.body, createdBy: req.user._id };
    const period = await ReportPeriod.create(periodData);
    return res.status(201).json({ success: true, data: period });
  } catch (err) {
    next(err);
  }
};

exports.getReportPeriodsByProject = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const periods = await ReportPeriod.find({ projectId }).sort({ startDate: 1 });
    return res.status(200).json({ success: true, count: periods.length, data: periods });
  } catch (err) {
    next(err);
  }
};
