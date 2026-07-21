const JsonManager = require('./JsonManager');

class ComptabiliteService {
  static getBalanceGenerale(projetId = null) {
    const ecritures = JsonManager.getEcrituresComptables()
      .filter(e => !projetId || e.projet_id === projetId);

    const comptes = {};
    for (const ecriture of ecritures) {
      for (const ligne of ecriture.lignes) {
        if (!comptes[ligne.compte]) {
          comptes[ligne.compte] = { numero: ligne.compte, intitule: ligne.intitule, total_debit: 0, total_credit: 0 };
        }
        comptes[ligne.compte].total_debit += ligne.debit || 0;
        comptes[ligne.compte].total_credit += ligne.credit || 0;
      }
    }

    return Object.values(comptes)
      .map(c => ({
        ...c,
        solde_debiteur: c.total_debit > c.total_credit ? c.total_debit - c.total_credit : 0,
        solde_crediteur: c.total_credit > c.total_debit ? c.total_credit - c.total_debit : 0
      }))
      .sort((a, b) => a.numero.localeCompare(b.numero));
  }

  static getGrandLivre(projetId = null, compteNumero = null) {
    const ecritures = JsonManager.getEcrituresComptables()
      .filter(e => !projetId || e.projet_id === projetId);

    const comptes = {};
    for (const ecriture of ecritures) {
      for (const ligne of ecriture.lignes) {
        if (compteNumero && ligne.compte !== compteNumero) continue;
        if (!comptes[ligne.compte]) {
          comptes[ligne.compte] = { numero: ligne.compte, intitule: ligne.intitule, mouvements: [] };
        }
        comptes[ligne.compte].mouvements.push({
          date: ecriture.date,
          libelle: ecriture.libelle,
          journal: ecriture.journal,
          debit: ligne.debit,
          credit: ligne.credit,
          ecriture_id: ecriture.id
        });
      }
    }

    // Sort movements by date and add running balance
    for (const compte of Object.values(comptes)) {
      compte.mouvements.sort((a, b) => a.date.localeCompare(b.date));
      let solde = 0;
      compte.mouvements = compte.mouvements.map(m => {
        solde += (m.debit || 0) - (m.credit || 0);
        return { ...m, solde_cumule: solde };
      });
      compte.total_debit = compte.mouvements.reduce((s, m) => s + (m.debit || 0), 0);
      compte.total_credit = compte.mouvements.reduce((s, m) => s + (m.credit || 0), 0);
      compte.solde = solde;
    }

    return Object.values(comptes).sort((a, b) => a.numero.localeCompare(b.numero));
  }

  static getCompteResultat(projetId = null) {
    const balance = this.getBalanceGenerale(projetId);

    const charges = balance.filter(c => c.numero.startsWith('6'));
    const produits = balance.filter(c => c.numero.startsWith('7'));

    const totalCharges = charges.reduce((s, c) => s + c.solde_debiteur, 0);
    const totalProduits = produits.reduce((s, c) => s + c.solde_crediteur, 0);

    return {
      charges,
      produits,
      total_charges: totalCharges,
      total_produits: totalProduits,
      resultat_net: totalProduits - totalCharges,
      type_resultat: totalProduits >= totalCharges ? 'excedent' : 'deficit'
    };
  }

  static getBilan(projetId = null) {
    const balance = this.getBalanceGenerale(projetId);

    const actif = {
      immobilise: balance.filter(c => c.numero.startsWith('2')),
      circulant: balance.filter(c => c.numero.startsWith('3')),
      tresorerie: balance.filter(c => c.numero.startsWith('5'))
    };

    const passif = {
      financement_permanent: balance.filter(c => c.numero.startsWith('1')),
      passif_circulant: balance.filter(c => c.numero.startsWith('4'))
    };

    const cpc = this.getCompteResultat(projetId);

    const totalActif = [...actif.immobilise, ...actif.circulant, ...actif.tresorerie]
      .reduce((s, c) => s + c.solde_debiteur, 0);

    const totalPassif = [...passif.financement_permanent, ...passif.passif_circulant]
      .reduce((s, c) => s + c.solde_crediteur, 0) + (cpc.resultat_net > 0 ? cpc.resultat_net : 0);

    return {
      actif: { ...actif, total: totalActif },
      passif: { ...passif, resultat: cpc.resultat_net, total: totalPassif }
    };
  }
}

module.exports = ComptabiliteService;
