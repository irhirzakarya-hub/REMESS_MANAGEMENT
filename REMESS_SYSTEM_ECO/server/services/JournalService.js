const JsonManager = require('./JsonManager');

class JournalService {
  /**
   * Add a new operation to a journal (banque or caisse).
   * This triggers: budget update, accounting entry, audit trail, and alert check.
   */
  static addOperation(projetId, journalType, operationData, userId) {
    const id = JsonManager.generateId(journalType === 'banque' ? 'JB' : 'JC');
    const now = new Date().toISOString();

    const operation = {
      id,
      numero_operation: `OP-${journalType === 'banque' ? 'BQ' : 'CA'}-${new Date().getFullYear()}-${id.slice(-5)}`,
      date: operationData.date,
      libelle: operationData.libelle,
      debit: parseFloat(operationData.debit) || 0,
      credit: parseFloat(operationData.credit) || 0,
      ligne_budgetaire_id: operationData.ligne_budgetaire_id || null,
      compte_debit: operationData.compte_debit,
      compte_credit: operationData.compte_credit,
      reference_bancaire: operationData.reference_bancaire || '',
      beneficiaire: operationData.beneficiaire || null,
      mode_paiement: operationData.mode_paiement || (journalType === 'banque' ? 'virement' : 'especes'),
      numero_piece: operationData.numero_piece || '',
      categorie: operationData.categorie || '',
      entite_payeuse: operationData.entite_payeuse || '',
      pieces_justificatives: [],
      statut: 'en_attente',
      valide_par: null,
      date_validation: null,
      observations: operationData.observations || '',
      metadata: { cree_par: userId, date_creation: now }
    };

    // Save to journal
    const journal = journalType === 'banque'
      ? JsonManager.getJournalBanque(projetId)
      : JsonManager.getJournalCaisse(projetId);

    if (!journal) throw new Error(`Journal ${journalType} non trouvé pour le projet ${projetId}`);
    journal.operations.push(operation);

    if (journalType === 'banque') {
      JsonManager.saveJournalBanque(projetId, journal);
    } else {
      JsonManager.saveJournalCaisse(projetId, journal);
    }

    // Update budget line
    if (operation.ligne_budgetaire_id && operation.debit > 0) {
      this.updateBudgetLine(operation.ligne_budgetaire_id, operation.debit);
    }

    // Generate accounting entry
    this.generateEcritureComptable(operation, projetId, journalType);

    // Log audit trail
    this.logAudit(userId, 'creation', `journal_${journalType}`, 'operation', id, projetId,
      `Création opération ${journalType}: ${operation.libelle}`);

    // Check alerts
    this.checkAlerts(projetId, operation);

    return operation;
  }

  static validateOperation(projetId, journalType, operationId, userId) {
    const journal = journalType === 'banque'
      ? JsonManager.getJournalBanque(projetId)
      : JsonManager.getJournalCaisse(projetId);

    const op = journal.operations.find(o => o.id === operationId);
    if (!op) throw new Error('Opération non trouvée');

    op.statut = 'valide';
    op.valide_par = userId;
    op.date_validation = new Date().toISOString();

    if (journalType === 'banque') {
      JsonManager.saveJournalBanque(projetId, journal);
    } else {
      JsonManager.saveJournalCaisse(projetId, journal);
    }

    this.logAudit(userId, 'validation', `journal_${journalType}`, 'operation', operationId, projetId,
      `Validation opération ${journalType}: ${op.libelle}`);

    return op;
  }

  static rejectOperation(projetId, journalType, operationId, userId, motif) {
    const journal = journalType === 'banque'
      ? JsonManager.getJournalBanque(projetId)
      : JsonManager.getJournalCaisse(projetId);

    const op = journal.operations.find(o => o.id === operationId);
    if (!op) throw new Error('Opération non trouvée');

    op.statut = 'rejete';
    op.observations = (op.observations ? op.observations + ' | ' : '') + `Rejeté: ${motif}`;

    if (journalType === 'banque') {
      JsonManager.saveJournalBanque(projetId, journal);
    } else {
      JsonManager.saveJournalCaisse(projetId, journal);
    }

    // Reverse budget if was counted
    if (op.ligne_budgetaire_id && op.debit > 0) {
      this.updateBudgetLine(op.ligne_budgetaire_id, -op.debit);
    }

    this.logAudit(userId, 'rejet', `journal_${journalType}`, 'operation', operationId, projetId,
      `Rejet opération: ${motif}`);

    return op;
  }

  static updateBudgetLine(lineId, amount) {
    const lines = JsonManager.getBudgetLines();
    const line = lines.find(l => l.id === lineId);
    if (line) {
      line.depenses_reelles = (line.depenses_reelles || 0) + amount;
      JsonManager.saveBudgetLines(lines);
    }
  }

  static generateEcritureComptable(operation, projetId, journalType) {
    const ecritures = JsonManager.getEcrituresComptables();
    const planComptable = JsonManager.getPlanComptable();

    const findCompteIntitule = (numero) => {
      for (const classe of (planComptable.classes || [])) {
        const compte = classe.comptes.find(c => c.numero === numero);
        if (compte) return compte.intitule;
      }
      return numero;
    };

    const lignes = [];
    if (operation.debit > 0) {
      lignes.push({ compte: operation.compte_debit, intitule: findCompteIntitule(operation.compte_debit), debit: operation.debit, credit: 0 });
      lignes.push({ compte: operation.compte_credit, intitule: findCompteIntitule(operation.compte_credit), debit: 0, credit: operation.debit });
    } else if (operation.credit > 0) {
      lignes.push({ compte: operation.compte_debit, intitule: findCompteIntitule(operation.compte_debit), debit: operation.credit, credit: 0 });
      lignes.push({ compte: operation.compte_credit, intitule: findCompteIntitule(operation.compte_credit), debit: 0, credit: operation.credit });
    }

    const ecriture = {
      id: JsonManager.generateId('EC'),
      date: operation.date,
      journal: journalType,
      operation_source_id: operation.id,
      projet_id: projetId,
      libelle: operation.libelle,
      lignes,
      statut: 'validee',
      metadata: { generee_automatiquement: true, date_creation: new Date().toISOString() }
    };

    ecritures.push(ecriture);
    JsonManager.saveEcrituresComptables(ecritures);
    return ecriture;
  }

  static logAudit(userId, action, module, entite, entiteId, projetId, description) {
    const trail = JsonManager.getAuditTrail();
    const users = JsonManager.getUsers();
    const user = users.find(u => u.id === userId);

    trail.push({
      id: JsonManager.generateId('AUD'),
      timestamp: new Date().toISOString(),
      utilisateur_id: userId,
      utilisateur_nom: user ? user.nom : 'Inconnu',
      action, module, entite,
      entite_id: entiteId,
      projet_id: projetId,
      description
    });

    JsonManager.saveAuditTrail(trail);
  }

  static checkAlerts(projetId, operation) {
    if (!operation.ligne_budgetaire_id) return;

    const lines = JsonManager.getBudgetLines();
    const line = lines.find(l => l.id === operation.ligne_budgetaire_id);
    if (!line) return;

    const alerts = JsonManager.getAlerts();
    const settings = JsonManager.getSettings();
    const seuils = settings.seuils_alertes || {};
    const tauxExecution = (line.depenses_reelles / line.budget_prevu) * 100;

    // Check budget overrun
    if (tauxExecution > 100 + (seuils.depassement_budget_pourcent || 10)) {
      const existingAlert = alerts.find(a =>
        a.type === 'depassement_budget' && a.ligne_budgetaire_id === line.id && !a.resolue);
      if (!existingAlert) {
        alerts.push({
          id: JsonManager.generateId('ALR'),
          type: 'depassement_budget',
          severite: 'haute',
          projet_id: projetId,
          ligne_budgetaire_id: line.id,
          message: `La ligne '${line.intitule}' a dépassé le budget de ${(tauxExecution - 100).toFixed(1)}%`,
          details: { budget_prevu: line.budget_prevu, depenses_reelles: line.depenses_reelles, depassement_pourcent: tauxExecution - 100 },
          date_creation: new Date().toISOString(),
          lue: false, resolue: false, assignee_a: 'USR-002'
        });
        JsonManager.saveAlerts(alerts);
      }
    }

    // Check near budget exhaustion
    if (tauxExecution > (seuils.budget_presque_epuise_pourcent || 90) && tauxExecution <= 100) {
      const existingAlert = alerts.find(a =>
        a.type === 'budget_presque_epuise' && a.ligne_budgetaire_id === line.id && !a.resolue);
      if (!existingAlert) {
        alerts.push({
          id: JsonManager.generateId('ALR'),
          type: 'budget_presque_epuise',
          severite: 'moyenne',
          projet_id: projetId,
          ligne_budgetaire_id: line.id,
          message: `La ligne '${line.intitule}' a consommé ${tauxExecution.toFixed(1)}% du budget`,
          details: { budget_prevu: line.budget_prevu, depenses_reelles: line.depenses_reelles, taux_execution: tauxExecution },
          date_creation: new Date().toISOString(),
          lue: false, resolue: false, assignee_a: 'USR-002'
        });
        JsonManager.saveAlerts(alerts);
      }
    }
  }

  static getJournalWithSolde(projetId, journalType) {
    const journal = journalType === 'banque'
      ? JsonManager.getJournalBanque(projetId)
      : JsonManager.getJournalCaisse(projetId);

    if (!journal) return null;

    let solde = journal.solde_initial || 0;
    const operationsWithSolde = journal.operations.map(op => {
      solde = solde - (op.debit || 0) + (op.credit || 0);
      return { ...op, solde_apres: solde };
    });

    return {
      ...journal,
      operations: operationsWithSolde,
      solde_actuel: solde,
      total_debits: journal.operations.reduce((sum, op) => sum + (op.debit || 0), 0),
      total_credits: journal.operations.reduce((sum, op) => sum + (op.credit || 0), 0)
    };
  }

  static deleteOperation(projetId, journalType, operationId, userId) {
    const journal = journalType === 'banque'
      ? JsonManager.getJournalBanque(projetId)
      : JsonManager.getJournalCaisse(projetId);

    const opIndex = journal.operations.findIndex(o => o.id === operationId);
    if (opIndex === -1) throw new Error('Opération non trouvée');
    const op = journal.operations[opIndex];

    if (op.ligne_budgetaire_id && op.debit > 0 && op.statut !== 'rejete') {
      this.updateBudgetLine(op.ligne_budgetaire_id, -op.debit);
    }

    const ecritures = JsonManager.getEcrituresComptables();
    const updatedEcritures = ecritures.filter(e => e.operation_source_id !== operationId);
    if (ecritures.length !== updatedEcritures.length) {
      JsonManager.saveEcrituresComptables(updatedEcritures);
    }

    journal.operations.splice(opIndex, 1);
    if (journalType === 'banque') {
      JsonManager.saveJournalBanque(projetId, journal);
    } else {
      JsonManager.saveJournalCaisse(projetId, journal);
    }

    this.logAudit(userId, 'suppression', `journal_${journalType}`, 'operation', operationId, projetId,
      `Suppression opération ${journalType}: ${op.libelle}`);

    return { success: true };
  }

  static updateOperation(projetId, journalType, operationId, newData, userId) {
    const journal = journalType === 'banque'
      ? JsonManager.getJournalBanque(projetId)
      : JsonManager.getJournalCaisse(projetId);

    const opIndex = journal.operations.findIndex(o => o.id === operationId);
    if (opIndex === -1) throw new Error('Opération non trouvée');
    const oldOp = journal.operations[opIndex];

    if (oldOp.statut !== 'rejete') {
      if (oldOp.ligne_budgetaire_id && oldOp.debit > 0) {
        this.updateBudgetLine(oldOp.ligne_budgetaire_id, -oldOp.debit);
      }
      const newDebit = parseFloat(newData.debit) || 0;
      if (newData.ligne_budgetaire_id && newDebit > 0) {
        this.updateBudgetLine(newData.ligne_budgetaire_id, newDebit);
      }
    }

    const updatedOp = {
      ...oldOp,
      date: newData.date || oldOp.date,
      libelle: newData.libelle || oldOp.libelle,
      debit: parseFloat(newData.debit) || 0,
      credit: parseFloat(newData.credit) || 0,
      ligne_budgetaire_id: newData.ligne_budgetaire_id !== undefined ? newData.ligne_budgetaire_id : oldOp.ligne_budgetaire_id,
      compte_debit: newData.compte_debit || oldOp.compte_debit,
      compte_credit: newData.compte_credit || oldOp.compte_credit,
      reference_bancaire: newData.reference_bancaire || oldOp.reference_bancaire,
      beneficiaire: newData.beneficiaire !== undefined ? newData.beneficiaire : oldOp.beneficiaire,
      mode_paiement: newData.mode_paiement || oldOp.mode_paiement,
      numero_piece: newData.numero_piece !== undefined ? newData.numero_piece : oldOp.numero_piece,
      categorie: newData.categorie !== undefined ? newData.categorie : oldOp.categorie,
      entite_payeuse: newData.entite_payeuse !== undefined ? newData.entite_payeuse : oldOp.entite_payeuse,
      observations: newData.observations !== undefined ? newData.observations : oldOp.observations,
      metadata: { ...oldOp.metadata, modifie_par: userId, date_modification: new Date().toISOString() }
    };

    journal.operations[opIndex] = updatedOp;

    if (journalType === 'banque') {
      JsonManager.saveJournalBanque(projetId, journal);
    } else {
      JsonManager.saveJournalCaisse(projetId, journal);
    }

    const ecritures = JsonManager.getEcrituresComptables();
    const filteredEcritures = ecritures.filter(e => e.operation_source_id !== operationId);
    JsonManager.saveEcrituresComptables(filteredEcritures);
    this.generateEcritureComptable(updatedOp, projetId, journalType);

    this.logAudit(userId, 'modification', `journal_${journalType}`, 'operation', operationId, projetId,
      `Modification opération ${journalType}: ${updatedOp.libelle}`);

    return updatedOp;
  }
}

module.exports = JournalService;
