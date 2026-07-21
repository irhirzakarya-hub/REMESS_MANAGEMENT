const mongoose = require("mongoose");

const journalOperationSchema = new mongoose.Schema({
  projectId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Project", 
    required: true,
    index: true 
  },
  numero_operation: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  journalType: {
    type: String,
    enum: ['BANQUE', 'CAISSE'],
    required: true,
    index: true
  },
  libelle: {
    type: String,
    required: true
  },
  debit: {
    type: Number,
    default: 0
  },
  credit: {
    type: Number,
    default: 0
  },
  ligne_budgetaire_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "BudgetLine",
    required: false,
    index: true
  },
  statut: {
    type: String,
    enum: ['en_attente', 'valide', 'rejete'],
    default: 'valide'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
}, { 
  timestamps: true 
});

module.exports = mongoose.model("JournalOperation", journalOperationSchema);
