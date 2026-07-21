const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema({
  nom: {
    type: String,
    required: true,
  },
  bailleur: {
    type: String,
    required: true,
  },
  date_debut: {
    type: Date,
    required: true,
  },
  date_fin: {
    type: Date,
    required: true,
  },
  devise: {
    type: String,
    default: "MAD",
  },
  numero_convention: {
    type: String,
  },
  statut: {
    type: String,
    enum: ['planifié', 'en cours', 'clôturé', 'suspendu'],
    default: 'planifié'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  isDeleted: {
    type: Boolean,
    default: false
  }
}, { 
  timestamps: true 
});

module.exports = mongoose.model("Project", projectSchema);
