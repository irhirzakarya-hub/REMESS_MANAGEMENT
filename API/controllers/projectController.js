const Project = require('../models/Project');

exports.createProject = async (req, res, next) => {
  try {
    const projectData = { ...req.body, createdBy: req.user._id };
    const project = await Project.create(projectData);
    return res.status(201).json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
};

exports.getProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({ isDeleted: false })
      .populate('createdBy', 'fullName email phone role')
      .sort({ createdAt: -1 })
      .lean();

    const projectIds = projects.map(p => p._id);
    const JournalOperation = require('../models/JournalOperation');
    const incomes = await JournalOperation.aggregate([
      { $match: { projectId: { $in: projectIds }, credit: { $gt: 0 }, statut: 'valide' } },
      { $group: { _id: "$projectId", totalIncomes: { $sum: "$credit" } } }
    ]);

    const incomesMap = {};
    incomes.forEach(inc => {
      incomesMap[inc._id.toString()] = inc.totalIncomes;
    });

    const populatedProjects = projects.map(p => ({
      ...p,
      totalIncomes: incomesMap[p._id.toString()] || 0
    }));

    return res.status(200).json({ success: true, count: populatedProjects.length, data: populatedProjects });
  } catch (err) {
    next(err);
  }
};

exports.getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, isDeleted: false })
      .populate('createdBy', 'fullName email phone role');
    if (!project) return res.status(404).json({ success: false, error: req.__('projects.not_found') });
    return res.status(200).json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
};

exports.updateProject = async (req, res, next) => {
  try {
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      req.body,
      { new: true, runValidators: true }
    );
    if (!project) return res.status(404).json({ success: false, error: req.__('projects.not_found') });
    return res.status(200).json({ success: true, data: project, message: req.__('projects.updated') });
  } catch (err) {
    next(err);
  }
};

exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { isDeleted: true },
      { new: true }
    );
    if (!project) return res.status(404).json({ success: false, error: req.__('projects.not_found') });
    return res.status(200).json({ success: true, data: {}, message: req.__('projects.deleted') });
  } catch (err) {
    next(err);
  }
};
