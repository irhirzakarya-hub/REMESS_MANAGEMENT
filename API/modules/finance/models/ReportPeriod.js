const mongoose = require("mongoose");
const { paginatePlugin, autoIndexPlugin } = require('../../../core/db/plugins');

const reportPeriodSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true, // e.g. "Rapport 1", "Rapport 2", "Rapport Global"
  },
  startDate: {
    type: Date,
    required: true,
  },
  endDate: {
    type: Date,
    required: true,
  },
  isGlobal: {
    type: Boolean,
    default: false // If true, it might span the whole project and serve as the final report
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  }
}, { 
  timestamps: true 
});

reportPeriodSchema.plugin(paginatePlugin);
reportPeriodSchema.plugin(autoIndexPlugin);

reportPeriodSchema.statics.searchableFields = ['name'];

module.exports = mongoose.model("ReportPeriod", reportPeriodSchema);
