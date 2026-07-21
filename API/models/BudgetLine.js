const mongoose = require("mongoose");

const budgetLineSchema = new mongoose.Schema({
  projectId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Project", 
    required: true,
    index: true 
  },
  code: {
    type: String,
    required: true,
  },
  intitule: {
    type: String,
    required: true
  },
  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category"
  },
  budget_prevu: {
    type: Number,
    default: 0
  },
  unite: {
    type: String,
    default: ""
  },
  nbre_unites: {
    type: Number,
    default: null
  },
  valeur_unitaire: {
    type: Number,
    default: null
  },
  // We keep track of real expenses here as a quick cache, 
  // though the report aggregates them live from operations.
  depenses_reelles: {
    type: Number,
    default: 0
  },
  recettes_reelles: {
    type: Number,
    default: 0
  }
}, { 
  timestamps: true 
});

// Create a compound index for efficient querying
budgetLineSchema.index({ projectId: 1, code: 1 }, { unique: false });

module.exports = mongoose.model("BudgetLine", budgetLineSchema);
