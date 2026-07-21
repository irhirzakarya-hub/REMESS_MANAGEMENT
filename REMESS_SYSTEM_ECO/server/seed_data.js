const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'data');

const saveJson = (filename, data) => {
  const fullPath = path.join(dataDir, filename);
  const dir = path.dirname(fullPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(fullPath, JSON.stringify(data, null, 2), 'utf8');
};

const budgetTemplate = [
  { code: '1.1.1', intitule: 'Coordinateur/chargé de projet', budget_prevu: 117000, nbre_unites_prevu: 14, valeur_unitaire_prevu: 9000, unite: 'Mois' },
  { code: '1.1.2', intitule: 'Responsable admin/finance', budget_prevu: 91000, nbre_unites_prevu: 14, valeur_unitaire_prevu: 7000, unite: 'Mois' },
  { code: '1.2.1', intitule: 'Directrice Générale (bénévole)', budget_prevu: 48000, nbre_unites_prevu: 1, valeur_unitaire_prevu: 48000, unite: 'Forfait' },
  { code: '1.2.2', intitule: 'Chargé de COM (bénévole)', budget_prevu: 9000, nbre_unites_prevu: 1, valeur_unitaire_prevu: 9000, unite: 'Forfait' },
  { code: '2.2.1', intitule: 'Perdiem forfaitaires (Restauration et hébergement)', budget_prevu: 43200, nbre_unites_prevu: 72, valeur_unitaire_prevu: 600, unite: 'Jour' },
  { code: '2.2.2', intitule: 'Remboursements des frais des missions', budget_prevu: 28800, nbre_unites_prevu: 1, valeur_unitaire_prevu: 28800, unite: 'Forfait' },
  { code: '3.1', intitule: 'Equipement informatique (Antivirus, mailing)', budget_prevu: 1400, nbre_unites_prevu: 1, valeur_unitaire_prevu: 1400, unite: 'Forfait' },
  { code: '3.2', intitule: 'Equipement bureautique (ecran, clavier, souris, disque externe)', budget_prevu: 5000, nbre_unites_prevu: 1, valeur_unitaire_prevu: 5000, unite: 'Forfait' },
  { code: '4.1.1', intitule: 'Restauration et hébergement formation plaidoyer', budget_prevu: 56000, nbre_unites_prevu: 20, valeur_unitaire_prevu: 2800, unite: 'Personne' },
  { code: '4.1.3', intitule: 'Accompagnement mise en œuvre stratégie plaidoyer', budget_prevu: 21600, nbre_unites_prevu: 1, valeur_unitaire_prevu: 21600, unite: 'Forfait' },
  { code: '4.1.4', intitule: 'Organisation dialogue multi-acteurs National (Rabat)', budget_prevu: 30000, nbre_unites_prevu: 1, valeur_unitaire_prevu: 30000, unite: 'Forfait' },
  { code: '4.1.5', intitule: 'Consultant/expert/formateur/modérateur/animateur', budget_prevu: 40700, nbre_unites_prevu: 1, valeur_unitaire_prevu: 40700, unite: 'J/H' },
  { code: '4.2.1', intitule: 'Restauration atelier stratégique', budget_prevu: 22000, nbre_unites_prevu: 1, valeur_unitaire_prevu: 22000, unite: 'Forfait' },
  { code: '4.2.2', intitule: 'Hébergement atelier stratégique', budget_prevu: 32400, nbre_unites_prevu: 1, valeur_unitaire_prevu: 32400, unite: 'Forfait' },
  { code: '4.2.3', intitule: 'Remboursement déplacement participantes - atelier stratégique', budget_prevu: 16600, nbre_unites_prevu: 1, valeur_unitaire_prevu: 16600, unite: 'Forfait' },
  { code: '4.2.4', intitule: 'Développement espace numérique collaboratif', budget_prevu: 37800, nbre_unites_prevu: 1, valeur_unitaire_prevu: 37800, unite: 'Forfait' },
  { code: '4.2.5', intitule: 'Consultant expert formateur (Act.2)', budget_prevu: 49000, nbre_unites_prevu: 1, valeur_unitaire_prevu: 49000, unite: 'Forfait' },
  { code: '4.3.1', intitule: 'Restauration formation montage projets/fundraising', budget_prevu: 22000, nbre_unites_prevu: 1, valeur_unitaire_prevu: 22000, unite: 'Forfait' },
  { code: '4.3.2', intitule: 'Hébergement formation montage projets/fundraising', budget_prevu: 64800, nbre_unites_prevu: 1, valeur_unitaire_prevu: 64800, unite: 'Forfait' },
  { code: '4.3.3', intitule: 'Remboursement déplacement formation montage projets', budget_prevu: 15500, nbre_unites_prevu: 1, valeur_unitaire_prevu: 15500, unite: 'Forfait' },
  { code: '4.3.4', intitule: 'Élaboration du guide des bailleurs', budget_prevu: 15500, nbre_unites_prevu: 1, valeur_unitaire_prevu: 15500, unite: 'Forfait' },
  { code: '4.3.5', intitule: 'Organisation webinaire national', budget_prevu: 20000, nbre_unites_prevu: 1, valeur_unitaire_prevu: 20000, unite: 'Forfait' },
  { code: '4.3.6', intitule: 'Consultant expert formateur (Act.3)', budget_prevu: 32000, nbre_unites_prevu: 1, valeur_unitaire_prevu: 32000, unite: 'Forfait' },
  { code: '6.1.1', intitule: 'Impression pour les 3 activités', budget_prevu: 8500, nbre_unites_prevu: 1, valeur_unitaire_prevu: 8500, unite: 'Forfait' },
  { code: '6.1.2', intitule: 'Consommables - fournitures de bureau', budget_prevu: 6000, nbre_unites_prevu: 1, valeur_unitaire_prevu: 6000, unite: 'Forfait' },
  { code: '6.1.3', intitule: 'Autres services (tél/fax, électricité, maintenance)', budget_prevu: 6000, nbre_unites_prevu: 1, valeur_unitaire_prevu: 6000, unite: 'Forfait' },
  { code: '6.1.4', intitule: 'Services financiers (frais bancaires, etc)', budget_prevu: 2400, nbre_unites_prevu: 1, valeur_unitaire_prevu: 2400, unite: 'Forfait' }
];

const generateId = () => Math.random().toString(36).substr(2, 9);

const projects = [
  {
    id: "p1",
    nom: "Projet 1 (Focus Plaidoyer)",
    description: "Projet AMUSSU - Exemple Plaidoyer",
    date_debut: "2026-01-01",
    date_fin: "2026-12-31",
    statut: "actif",
    budget_total: 703500,
    devise: "MAD",
    bailleur: { nom: "AMUSSU", pays: "Maroc" },
    numero_convention: "CONV-2026-001"
  },
  {
    id: "p2",
    nom: "Projet 2 (Focus Gouvernance)",
    description: "Projet AMUSSU - Exemple Gouvernance",
    date_debut: "2026-01-01",
    date_fin: "2026-12-31",
    statut: "actif",
    budget_total: 703500,
    devise: "MAD",
    bailleur: { nom: "AMUSSU", pays: "Maroc" },
    numero_convention: "CONV-2026-002"
  },
  {
    id: "p3",
    nom: "Projet 3 (Focus Digital)",
    description: "Projet AMUSSU - Exemple Digital",
    date_debut: "2026-01-01",
    date_fin: "2026-12-31",
    statut: "actif",
    budget_total: 703500,
    devise: "MAD",
    bailleur: { nom: "AMUSSU", pays: "Maroc" },
    numero_convention: "CONV-2026-003"
  }
];

const budgetLines = [];
projects.forEach(p => {
  budgetTemplate.forEach(t => {
    budgetLines.push({
      id: `bl_${p.id}_${t.code}`,
      projet_id: p.id,
      code: t.code,
      intitule: t.intitule,
      budget_prevu: t.budget_prevu,
      nbre_unites_prevu: t.nbre_unites_prevu,
      valeur_unitaire_prevu: t.valeur_unitaire_prevu,
      unite: t.unite
    });
  });
});

const getLigne = (pid, code) => budgetLines.find(bl => bl.projet_id === pid && bl.code === code).id;

const createOp = (date, piece, libelle, beneficiaire, debit, credit, code, mode, ref = '', obs = '') => ({
  id: generateId(),
  date,
  numero_piece: piece,
  libelle,
  beneficiaire,
  debit,
  credit,
  ligne_budgetaire_code: code,
  mode_paiement: mode,
  reference_bancaire: ref,
  observations: obs,
  statut: 'valide',
  pieces_justificatives: []
});

const addProjectData = (pNum, pid) => {
  const bOps = [];
  const cOps = [];
  
  let soldeB = 0;
  let soldeC = pNum === 1 ? 5000 : pNum === 2 ? 8000 : 2000;

  const addB = (date, piece, lib, benef, montant, code, mode, ref = '') => {
    const op = createOp(date, piece, lib, benef, montant, 0, code, mode, ref);
    op.ligne_budgetaire_id = code ? getLigne(pid, code) : null;
    op.solde_apres = soldeB - montant;
    soldeB -= montant;
    bOps.push(op);
  };
  
  const addBIn = (date, piece, lib, benef, montant, mode) => {
    const op = createOp(date, piece, lib, benef, 0, montant, null, mode);
    op.solde_apres = soldeB + montant;
    soldeB += montant;
    bOps.push(op);
  };

  const addC = (date, piece, lib, benef, montant, code) => {
    const op = createOp(date, piece, lib, benef, montant, 0, code, 'Espèces');
    op.ligne_budgetaire_id = code ? getLigne(pid, code) : null;
    op.solde_apres = soldeC - montant;
    soldeC -= montant;
    cOps.push(op);
  };

  addBIn('2026-01-10', 'TR1', 'Subvention 1ère tranche', 'AMUSSU', 350000, 'Virement');

  if (pNum === 1) {
    addB('2026-01-25', 'V01', 'Salaire Coordinateur Janvier', 'Zineb B.', 9000, '1.1.1', 'Virement');
    addB('2026-02-25', 'V02', 'Salaire Coordinateur Février', 'Zineb B.', 9000, '1.1.1', 'Virement');
    addB('2026-02-15', 'V03', 'Hôtel formation Plaidoyer (2j x 20p)', 'Hotel Ibis', 22000, '4.1.1', 'Virement');
    addB('2026-03-10', 'V04', 'Honoraires expert plaidoyer', 'Cabinet X', 15000, '4.1.5', 'Virement');
    
    addC('2026-01-20', 'PC01', 'Achat fournitures', 'Librairie', 850, '6.1.2');
    addC('2026-02-14', 'PC02', 'Perdiem animateur', 'Ali S.', 600, '2.2.1');
    addC('2026-02-16', 'PC03', 'Transport participants plaidoyer', 'Divers', 1200, '2.2.2');
    
    addBIn('2026-06-01', 'TR2', 'Subvention 2ème tranche', 'AMUSSU', 150000, 'Virement');
  } 
  else if (pNum === 2) {
    addB('2026-02-05', 'V01', 'Hôtel Atelier stratégique', 'Hotel Rabat', 31000, '4.2.2', 'Virement');
    addB('2026-02-10', 'V02', 'Honoraires formateur gouvernance', 'Expert Y', 20000, '4.2.5', 'Virement');
    addB('2026-04-10', 'V03', 'Restauration formation fundraising', 'Traiteur M', 15000, '4.3.1', 'Virement');
    addB('2026-05-25', 'V04', 'Salaire Admin Mai', 'Afaf B.', 7000, '1.1.2', 'Virement');
    
    addC('2026-02-06', 'PC01', 'Remboursement transport participantes', 'Divers', 2400, '4.2.3');
    addC('2026-03-01', 'PC02', 'Frais internet (quote part)', 'Maroc Telecom', 250, '6.1.3');
    addC('2026-04-11', 'PC03', 'Transport participants fundraising', 'Divers', 3100, '4.3.3');
  }
  else if (pNum === 3) {
    addB('2026-01-15', 'V01', 'Achat PC et imprimantes', 'Electroplanet', 4800, '3.2', 'Virement');
    addB('2026-02-20', 'V02', 'Agence web - Espace collaboratif', 'Sora Digital', 35000, '4.2.4', 'Virement');
    addB('2026-05-10', 'V03', 'Organisation Webinaire', 'Zoom & Agence', 18000, '4.3.5', 'Virement');
    addB('2026-06-05', 'V04', 'Elaboration guide bailleurs (impression)', 'Imprimerie Z', 12000, '4.3.4', 'Virement');
    
    addC('2026-01-18', 'PC01', 'Achat Antivirus Kaspersky', 'Store', 900, '3.1');
    addC('2026-03-15', 'PC02', 'Cartouches encre', 'Librairie', 1100, '6.1.2');
    addC('2026-05-12', 'PC03', 'Frais bancaires caisse', 'Banque', 55, '6.1.4');
  }

  saveJson(`journal_banque/${pid}.json`, {
    id: `jb_${pid}`,
    projet_id: pid,
    compte_bancaire: 'BMCE - 011 780 0000 00 00 11',
    operations: bOps
  });

  saveJson(`journal_caisse/${pid}.json`, {
    id: `jc_${pid}`,
    projet_id: pid,
    responsable: 'Responsable Financier',
    plafond_caisse: (pNum === 1 ? 5000 : pNum === 2 ? 8000 : 2000).toString(),
    operations: cOps
  });
};

addProjectData(1, 'p1');
addProjectData(2, 'p2');
addProjectData(3, 'p3');

saveJson('projects.json', { projects });
saveJson('budget_lines.json', { budget_lines: budgetLines });
saveJson('pieces_justificatives.json', { pieces_justificatives: [] });

console.log('Seed completed successfully!');
