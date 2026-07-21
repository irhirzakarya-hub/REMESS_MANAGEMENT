const JsonManager = require('./JsonManager');

class ReportService {
  /**
   * Structure budget lines into sections matching Annexe VII format
   */
  static getBudgetSections() {
    return [
      {
        id: 'section-1',
        code: '1',
        titre: '1. Ressources humaines',
        sous_sections: [
          { code: '1.1', titre: '1.1 Personnel salarié', codes: ['1.1.1', '1.1.2', '1.1.3'] },
          { code: '1.2', titre: '1.2 Bénévole (contribution association)', codes: ['1.2.1', '1.2.2'] }
        ]
      },
      {
        id: 'section-2',
        code: '2',
        titre: '2. Voyage du personnel',
        sous_sections: [
          { code: '2.2', titre: '2.2 Allocations journalières', codes: ['2.2.1', '2.2.2'] }
        ]
      },
      {
        id: 'section-3',
        code: '3',
        titre: '3. Équipement et fournitures',
        sous_sections: [
          { code: '3', titre: 'Équipement', codes: ['3.1', '3.2'] }
        ]
      },
      {
        id: 'section-4',
        code: '4',
        titre: '4. Ateliers/Formations/Conférences/Colloques',
        sous_sections: [
          { code: '4.1', titre: '4.1 Activité 1 (Plaidoyer)', codes: ['4.1.1', '4.1.2', '4.1.3', '4.1.4', '4.1.5'] },
          { code: '4.2', titre: '4.2 Activité 2 (Gouvernance)', codes: ['4.2.1', '4.2.2', '4.2.3', '4.2.4', '4.2.5'] },
          { code: '4.3', titre: '4.3 Activité 3 (Financement)', codes: ['4.3.1', '4.3.2', '4.3.3', '4.3.4', '4.3.5', '4.3.6'] }
        ]
      },
      {
        id: 'section-5',
        code: '5',
        titre: '5. Informations et Promotion',
        sous_sections: []
      },
      {
        id: 'section-6',
        code: '6',
        titre: '6. Autres dépenses',
        sous_sections: [
          { code: '6.1', titre: 'Fonctionnement', codes: ['6.1.1', '6.1.2', '6.1.3', '6.1.4'] }
        ]
      }
    ];
  }

  /**
   * Define reporting periods
   */
  static getPeriodes(projet) {
    return [
      {
        id: 'intermediaire1',
        label: 'Rapport Intermédiaire 1',
        date_debut: projet.date_debut,
        date_fin: '2026-02-28'
      },
      {
        id: 'intermediaire2',
        label: 'Rapport Intermédiaire 2',
        date_debut: '2026-03-01',
        date_fin: '2026-05-30'
      },
      {
        id: 'final',
        label: 'Rapport Final',
        date_debut: projet.date_debut,
        date_fin: projet.date_fin
      },
      {
        id: 'global',
        label: 'Rapport Global (toutes périodes)',
        date_debut: projet.date_debut,
        date_fin: projet.date_fin
      }
    ];
  }

  /**
   * Calculate real expenses from journal operations for a given budget line
   * This is the core auto-fill logic: Journal Banque + Journal Caisse → Rapport
   */
  static calculateDepensesFromJournal(projetId, ligneBudgetaireId, dateDebut, dateFin) {
    const journalBanque = JsonManager.getJournalBanque(projetId);
    const journalCaisse = JsonManager.getJournalCaisse(projetId);

    let total = 0;
    let nbreUnites = 0;

    const processOps = (operations) => {
      if (!operations) return;
      for (const op of operations) {
        if (op.ligne_budgetaire_id !== ligneBudgetaireId) continue;
        if (op.statut === 'rejete') continue;
        if (dateDebut && op.date < dateDebut) continue;
        if (dateFin && op.date > dateFin) continue;
        if (op.debit > 0) {
          total += op.debit;
          nbreUnites++;
        }
      }
    };

    if (journalBanque) processOps(journalBanque.operations);
    if (journalCaisse) processOps(journalCaisse.operations);

    return { total, nbreUnites };
  }

  /**
   * Calculate cumulative expenses before a given period
   */
  static calculateCumulAvant(projetId, ligneBudgetaireId, dateDebutPeriode) {
    if (!dateDebutPeriode) return 0;
    const journalBanque = JsonManager.getJournalBanque(projetId);
    const journalCaisse = JsonManager.getJournalCaisse(projetId);
    let total = 0;

    const processOps = (operations) => {
      if (!operations) return;
      for (const op of operations) {
        if (op.ligne_budgetaire_id !== ligneBudgetaireId) continue;
        if (op.statut === 'rejete') continue;
        if (op.date < dateDebutPeriode && op.debit > 0) {
          total += op.debit;
        }
      }
    };

    if (journalBanque) processOps(journalBanque.operations);
    if (journalCaisse) processOps(journalCaisse.operations);
    return total;
  }

  /**
   * Generate the full Rapport Financier matching Annexe VII format
   * Data is calculated AUTOMATICALLY from Journal Banque + Journal Caisse
   */
  static getRapportFinancier(projetId, periodeId) {
    const projects = JsonManager.getProjects();
    const projet = projects.find(p => p.id === projetId);
    if (!projet) throw new Error('Projet non trouvé');

    const budgetLines = JsonManager.getBudgetLines().filter(bl => bl.projet_id === projetId);
    const journalBanque = JsonManager.getJournalBanque(projetId);
    const journalCaisse = JsonManager.getJournalCaisse(projetId);

    // Determine period
    const periodes = this.getPeriodes(projet);
    const periode = periodes.find(p => p.id === (periodeId || 'global')) || periodes[periodes.length - 1];

    // Build lines with auto-calculated values from journals
    const lignesRapport = budgetLines.map(bl => {
      // Calculate expenses from journals for this period
      const depensesPeriode = this.calculateDepensesFromJournal(
        projetId, bl.id, periode.date_debut, periode.date_fin
      );

      // Calculate cumulative expenses before this period
      const cumulAvant = periodeId && periodeId !== 'global'
        ? this.calculateCumulAvant(projetId, bl.id, periode.date_debut)
        : 0;

      // Total cumulative
      const coutsCumulatifs = depensesPeriode.total + cumulAvant;

      // Budget values
      const budgetPrevu = parseFloat(bl.budget_prevu) || 0;
      const valeurUnitaire = depensesPeriode.nbreUnites > 0
        ? depensesPeriode.total / depensesPeriode.nbreUnites
        : 0;

      // Variation
      const variationValeur = budgetPrevu - coutsCumulatifs;
      const variationPourcent = budgetPrevu > 0
        ? ((budgetPrevu - coutsCumulatifs) / budgetPrevu)
        : 0;

      const tauxExecution = budgetPrevu > 0
        ? (coutsCumulatifs / budgetPrevu) * 100
        : 0;

      return {
        id: bl.id,
        code: bl.code,
        intitule: bl.intitule,
        categorie: bl.categorie,
        compte_comptable: bl.compte_comptable,
        // Budget prévu au contrat
        unite: bl.unite || '',
        nbre_unites_prevu: bl.nbre_unites_prevu || '',
        valeur_unitaire_prevu: bl.valeur_unitaire_prevu || '',
        budget_prevu: budgetPrevu,
        budget_amussu: bl.budget_amussu || budgetPrevu,
        // Réallocation
        reallocation: bl.reallocation || '',
        // Dépenses supportées (calculées auto du journal)
        nbre_unites_reel: depensesPeriode.nbreUnites,
        valeur_unitaire_reel: Math.round(valeurUnitaire * 100) / 100,
        depenses_periode: Math.round(depensesPeriode.total * 100) / 100,
        // Cumulatifs
        couts_cumulatifs_avant: Math.round(cumulAvant * 100) / 100,
        couts_cumulatifs_total: Math.round(coutsCumulatifs * 100) / 100,
        // Variation
        variation_valeur: Math.round(variationValeur * 100) / 100,
        variation_pourcent: Math.round(variationPourcent * 10000) / 10000,
        // Legacy fields
        depenses_reelles: Math.round(coutsCumulatifs * 100) / 100,
        solde_restant: Math.round(variationValeur * 100) / 100,
        taux_execution: Math.round(tauxExecution * 10) / 10,
        ecart: Math.round(variationValeur * 100) / 100,
        statut: tauxExecution > 100 ? 'depassement'
          : tauxExecution > 90 ? 'attention'
          : tauxExecution < 30 && budgetPrevu > 0 ? 'sous_consommation'
          : 'normal'
      };
    });

    // Build sections for Annexe VII format
    const sections = this.getBudgetSections();
    const sectionsRapport = sections.map(section => {
      const sousSecData = section.sous_sections.map(ss => {
        const lignes = lignesRapport.filter(l => ss.codes.includes(l.code));
        const sousTotal = {
          budget_prevu: lignes.reduce((s, l) => s + l.budget_prevu, 0),
          depenses_periode: lignes.reduce((s, l) => s + l.depenses_periode, 0),
          couts_cumulatifs_avant: lignes.reduce((s, l) => s + l.couts_cumulatifs_avant, 0),
          couts_cumulatifs_total: lignes.reduce((s, l) => s + l.couts_cumulatifs_total, 0),
          variation_valeur: lignes.reduce((s, l) => s + l.variation_valeur, 0)
        };
        return { ...ss, lignes, sous_total: sousTotal };
      });

      const allLignesInSection = sousSecData.flatMap(ss => ss.lignes);
      const sectionTotal = {
        budget_prevu: allLignesInSection.reduce((s, l) => s + l.budget_prevu, 0),
        depenses_periode: allLignesInSection.reduce((s, l) => s + l.depenses_periode, 0),
        couts_cumulatifs_avant: allLignesInSection.reduce((s, l) => s + l.couts_cumulatifs_avant, 0),
        couts_cumulatifs_total: allLignesInSection.reduce((s, l) => s + l.couts_cumulatifs_total, 0),
        variation_valeur: allLignesInSection.reduce((s, l) => s + l.variation_valeur, 0)
      };

      return {
        ...section,
        sous_sections: sousSecData,
        total: sectionTotal
      };
    });

    // Global totals
    const totalBudget = lignesRapport.reduce((s, l) => s + l.budget_prevu, 0);
    const totalDepensesPeriode = lignesRapport.reduce((s, l) => s + l.depenses_periode, 0);
    const totalCumulAvant = lignesRapport.reduce((s, l) => s + l.couts_cumulatifs_avant, 0);
    const totalCumulTotal = lignesRapport.reduce((s, l) => s + l.couts_cumulatifs_total, 0);

    // Separate direct costs from admin costs
    const lignesDirectes = lignesRapport.filter(l => l.code !== 'ADM');
    const ligneAdmin = lignesRapport.find(l => l.code === 'ADM');

    const totalCoutsDirects = lignesDirectes.reduce((s, l) => s + l.budget_prevu, 0);
    const totalDepensesDirectes = lignesDirectes.reduce((s, l) => s + l.couts_cumulatifs_total, 0);

    return {
      projet: {
        id: projet.id,
        nom: projet.nom,
        bailleur: typeof projet.bailleur === 'object' ? projet.bailleur.nom : projet.bailleur,
        date_debut: projet.date_debut,
        date_fin: projet.date_fin,
        devise: projet.devise,
        numero_convention: projet.numero_convention
      },
      periode: {
        id: periode.id,
        label: periode.label,
        date_debut: periode.date_debut,
        date_fin: periode.date_fin
      },
      periodes_disponibles: periodes.map(p => ({ id: p.id, label: p.label })),
      // Flat list (legacy compatibility)
      lignes: lignesRapport,
      // Structured sections (Annexe VII format)
      sections: sectionsRapport,
      // Totals
      resume: {
        budget_total: totalBudget,
        depenses_totales: totalCumulTotal,
        depenses_periode: totalDepensesPeriode,
        couts_cumulatifs_avant: totalCumulAvant,
        solde_restant: totalBudget - totalCumulTotal,
        taux_execution_global: totalBudget > 0
          ? Math.round((totalCumulTotal / totalBudget) * 1000) / 10
          : 0,
        // Annexe VII specific
        total_couts_directs: totalCoutsDirects,
        depenses_couts_directs: totalDepensesDirectes,
        couts_administratifs: ligneAdmin ? {
          budget_prevu: ligneAdmin.budget_prevu,
          depenses: ligneAdmin.couts_cumulatifs_total
        } : null,
        total_projet: totalBudget,
        nombre_operations_banque: journalBanque?.operations?.length || 0,
        nombre_operations_caisse: journalCaisse?.operations?.length || 0
      },
      alertes: lignesRapport
        .filter(l => l.statut !== 'normal' && l.statut !== 'sous_consommation')
        .map(l => ({
          ligne: l.intitule,
          type: l.statut,
          message: l.statut === 'depassement'
            ? `Dépassement de ${(l.taux_execution - 100).toFixed(1)}%`
            : `${l.taux_execution}% consommé - attention`
        })),
      date_generation: new Date().toISOString()
    };
  }

  static getDashboardData() {
    const projects = JsonManager.getProjects();
    const budgetLines = JsonManager.getBudgetLines();
    const alerts = JsonManager.getAlerts().filter(a => !a.resolue);

    const projetsActifs = projects.filter(p => p.statut === 'actif');
    const projetsTermines = projects.filter(p => p.statut === 'termine');
    const totalBudget = projetsActifs.reduce((s, p) => s + p.budget_total, 0);

    // Calculate total expenses from journals (not just budget_lines.depenses_reelles)
    let totalDepenses = 0;
    const allOperations = [];

    for (const projet of projetsActifs) {
      const jb = JsonManager.getJournalBanque(projet.id);
      const jc = JsonManager.getJournalCaisse(projet.id);
      if (jb) {
        const validOps = jb.operations.filter(o => o.statut === 'valide' || o.statut === 'en_attente');
        allOperations.push(...validOps.map(o => ({ ...o, projet_id: projet.id })));
        totalDepenses += validOps.reduce((s, o) => s + (o.debit || 0), 0);
      }
      if (jc) {
        const validOps = jc.operations.filter(o => o.statut === 'valide' || o.statut === 'en_attente');
        allOperations.push(...validOps.map(o => ({ ...o, projet_id: projet.id })));
        totalDepenses += validOps.reduce((s, o) => s + (o.debit || 0), 0);
      }
    }

    // Monthly expenses for chart
    const monthlyExpenses = {};
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
    for (const op of allOperations) {
      if (op.debit > 0) {
        const date = new Date(op.date);
        if (isNaN(date.getTime())) continue;
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const label = `${months[date.getMonth()]} ${date.getFullYear()}`;
        monthlyExpenses[key] = monthlyExpenses[key] || { mois: label, montant: 0 };
        monthlyExpenses[key].montant += op.debit;
      }
    }

    // Budget by project for donut chart
    const budgetParProjet = projetsActifs.map(p => {
      let depenses = 0;
      const jb = JsonManager.getJournalBanque(p.id);
      const jc = JsonManager.getJournalCaisse(p.id);
      if (jb) depenses += jb.operations.filter(o => o.statut !== 'rejete').reduce((s, o) => s + (o.debit || 0), 0);
      if (jc) depenses += jc.operations.filter(o => o.statut !== 'rejete').reduce((s, o) => s + (o.debit || 0), 0);
      return {
        nom: p.nom.length > 25 ? p.nom.substring(0, 25) + '...' : p.nom,
        budget: p.budget_total,
        depenses
      };
    });

    // Recent operations
    const recentOps = allOperations
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 8)
      .map(op => {
        const projet = projects.find(p => p.id === op.projet_id);
        return {
          id: op.id,
          date: op.date,
          libelle: op.libelle,
          montant: op.debit || op.credit,
          type: op.debit > 0 ? 'debit' : 'credit',
          projet: projet ? projet.nom : '',
          statut: op.statut
        };
      });

    return {
      kpis: {
        budget_total: totalBudget,
        depenses_totales: totalDepenses,
        solde_restant: totalBudget - totalDepenses,
        projets_actifs: projetsActifs.length,
        projets_termines: projetsTermines.length,
        alertes_non_resolues: alerts.length,
        taux_execution_moyen: totalBudget > 0 ? Math.round((totalDepenses / totalBudget) * 1000) / 10 : 0
      },
      graphiques: {
        depenses_mensuelles: Object.values(monthlyExpenses).sort((a, b) => a.mois.localeCompare(b.mois)),
        budget_par_projet: budgetParProjet
      },
      operations_recentes: recentOps,
      alertes_recentes: alerts.slice(0, 5)
    };
  }
}

module.exports = ReportService;
