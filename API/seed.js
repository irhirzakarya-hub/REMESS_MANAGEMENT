'use strict';

const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: __dirname + '/.env' });

const connectDB = require('./config/db');
const User = require('./modules/users/models/User');
const Project = require('./modules/projects/models/Project');
const Category = require('./modules/categories/models/Category');
const BudgetLine = require('./modules/finance/models/BudgetLine');
const JournalOperation = require('./modules/finance/models/JournalOperation');
const BankAccount = require('./modules/bankAccounts/models/BankAccount');
const Beneficiary = require('./modules/Beneficiarys/models/Beneficiary');
const AuthCredential = require('./modules/auth/models/AuthCredential');
const { hashPassword } = require('./core/auth/password');

const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomDate = (s, e) => new Date(s.getTime() + Math.random() * (e.getTime() - s.getTime()));
const pad = (n, l = 3) => String(n).padStart(l, '0');

const seedData = async () => {
  try {
    await connectDB();
    console.log('? MongoDB Connected');
    await mongoose.connection.db.dropDatabase();
    console.log('? Database dropped\n');

    // 1. Admin
    const user = await User.create({ fullName: 'Admin User', email: 'admin01@example.com', role: 'owner', status: 'active' });
    await AuthCredential.create({ user: user._id, provider: 'local', password_hash: await hashPassword('Password123') });
    const uid = user._id;
    console.log('? Admin user created');

    // 2. Categories
    const catNames = ['Équipement', 'Ressources Humaines', 'Déplacements & Missions', 'Communication & Médias', 'Consulting & Expertise', 'Infrastructures', 'Formation'];
    const cats = await Category.insertMany(catNames.map(n => ({ name: n, description: `Catégorie ${n}`, createdBy: uid })));
    const C = {}; cats.forEach(c => { C[c.name] = c; });
    console.log(`? ${cats.length} categories`);

    // 3. Beneficiarys (13)
    const bens = await Beneficiary.insertMany([
      { nom: 'Union Européenne – DG NEAR', type: 'Beneficiary', email: 'contact@near.eu', telephone: '+32 2 299 11 11', site_web: 'https://ec.europa.eu/near', adresse: 'Bruxelles, Belgique', notes: 'Programme ENI Sud.', createdBy: uid },
      { nom: 'Agence Française de Développement', type: 'Beneficiary', email: 'afd@afd.fr', telephone: '+33 1 53 44 31 31', site_web: 'https://www.afd.fr', adresse: 'Paris, France', notes: 'Prêt concessionnel bonifié.', createdBy: uid },
      { nom: 'Banque Mondiale', type: 'Beneficiary', email: 'info@worldbank.org', telephone: '+1 202 473 1000', site_web: 'https://www.worldbank.org', adresse: 'Washington D.C., USA', notes: 'Don IDA renforcement institutionnel.', createdBy: uid },
      { nom: 'PNUD Maroc', type: 'Beneficiary', email: 'contact.ma@undp.org', telephone: '+212 5 37 76 41 75', site_web: 'https://www.ma.undp.org', adresse: 'Rabat, Maroc', notes: 'Appui développement durable.', createdBy: uid },
      { nom: 'USAID Maroc', type: 'Beneficiary', email: 'usaidmoroc@usaid.gov', telephone: '+212 5 22 26 45 00', site_web: 'https://ma.usaid.gov', adresse: 'Casablanca, Maroc', notes: 'Coopération américaine.', createdBy: uid },
      { nom: 'GIZ Deutsche Zusammenarbeit', type: 'Beneficiary', email: 'info@giz.de', telephone: '+49 61 96 79 0', site_web: 'https://www.giz.de', adresse: 'Bonn, Allemagne', notes: 'Coopération technique allemande.', createdBy: uid },
      { nom: 'Fonds Hassan II', type: 'Beneficiary', email: 'contact@fondshassanii.ma', telephone: '+212 5 37 21 00 00', site_web: 'https://www.fondshassanii.ma', adresse: 'Rabat, Maroc', notes: 'Subvention nationale marocaine.', createdBy: uid },
      { nom: 'Millenium Challenge Corporation', type: 'Beneficiary', email: 'contact@mcc.gov', telephone: '+1 202 521 3600', site_web: 'https://www.mcc.gov', adresse: 'Washington D.C., USA', notes: 'Compact MCC infrastructures.', createdBy: uid },
      { nom: 'REMESS Association', type: 'partenaire', email: 'direction@remess.ma', telephone: '+212 5 28 87 00 00', site_web: 'https://www.remess.ma', adresse: 'Taroudant, Maroc', notes: 'ONG partenaire de mise en oeuvre.', createdBy: uid },
      { nom: 'Association AMIDEAST', type: 'partenaire', email: 'morocco@amideast.org', telephone: '+212 5 37 76 30 00', site_web: 'https://www.amideast.org', adresse: 'Rabat, Maroc', notes: 'Partenaire formation éducation.', createdBy: uid },
      { nom: 'Conseil Régional Souss-Massa', type: 'partenaire', email: 'cr@souss-massa.ma', telephone: '+212 5 28 22 00 00', site_web: 'https://souss-massa.ma', adresse: 'Agadir, Maroc', notes: 'Collectivité territoriale partenaire.', createdBy: uid },
      { nom: 'Oxfam International', type: 'Beneficiary', email: 'info@oxfam.org', telephone: '+44 1865 473 727', site_web: 'https://www.oxfam.org', adresse: 'Oxford, UK', notes: 'Aide humanitaire et développement.', createdBy: uid },
      { nom: "Ministère de l'Économie – Maroc", type: 'partenaire', email: 'info@finances.gov.ma', telephone: '+212 5 37 67 77 00', site_web: 'https://www.finances.gov.ma', adresse: 'Rabat, Maroc', notes: 'Partenaire institutionnel marocain.', createdBy: uid },
    ]);
    console.log(`? ${bens.length} Beneficiarys`);

    // 4. Bank Accounts (6)
    const bas = await BankAccount.insertMany([
      { nom: 'Compte Principal REMESS BP2026', banque: 'Banque Populaire', rib: '1450000234567890123456', devise: 'MAD', solde_initial: 250000, notes: 'Actif depuis 2019 avec solde reporté avant démarrage projet.', createdBy: uid },
      { nom: 'Compte SGMA – Eau Potable', banque: 'Société Générale Maroc', rib: '0227800012345678901234', devise: 'MAD', solde_initial: 0, notes: 'Compte dédié ouvert à la signature convention WB. Zéro initial.', createdBy: uid },
      { nom: 'Compte CIH – Santé Rurale', banque: 'CIH Bank', rib: '2307800098765432109876', devise: 'MAD', solde_initial: 0, notes: 'Tranche partielle reçue — en attente 2ème tranche AFD.', createdBy: uid },
      { nom: 'Compte AWB – Éducation Souss', banque: 'Attijariwafa Bank', rib: '0078000456789012345678', devise: 'MAD', solde_initial: 150000, notes: 'Convention GIZ signée mais aucune tranche reçue. Solde initial seul.', createdBy: uid },
      { nom: 'Compte Partagé BP – Éco & Agri', banque: 'Banque Populaire', rib: '1450000789012345678901', devise: 'MAD', solde_initial: 80000, notes: 'Compte mutualisé: Projet Éducation (P4) + Agriculture (P5).', createdBy: uid },
      { nom: 'Compte BMCE – Programme USAID', banque: 'Bank of Africa (BMCE)', rib: '0115601234567890123456', devise: 'MAD', solde_initial: 500000, notes: 'Grand solde initial transféré par USAID avant démarrage programme.', createdBy: uid },
    ]);
    const [ba1, ba2, ba3, ba4, ba5, ba6] = bas;
    console.log(`? ${bas.length} bank accounts`);

    // 5. Projects (5)
    const projs = await Project.insertMany([
      { nom: "Projet d'Aménagement Territorial 2021-2026", Beneficiary: 'Union Européenne', date_debut: new Date('2021-03-01'), date_fin: new Date('2026-02-28'), budget_conventionne: 1800000, numero_convention: 'EU/MA/2021/034-771', statut: 'en cours', beneficiaire: bens[0]._id, bankAccounts: [ba1._id], createdBy: uid },
      { nom: 'Programme Eau Potable Zones Rurales', Beneficiary: 'Banque Mondiale', date_debut: new Date('2022-06-01'), date_fin: new Date('2025-05-31'), budget_conventionne: 3500000, numero_convention: 'WB/IDA/MA/2022/089', statut: 'en cours', beneficiaire: bens[2]._id, bankAccounts: [ba2._id], createdBy: uid },
      { nom: 'Renforcement Système de Santé Rurale Souss', Beneficiary: 'AFD France', date_debut: new Date('2023-01-01'), date_fin: new Date('2025-12-31'), budget_conventionne: 2200000, numero_convention: 'AFD/2023/CMA-7201', statut: 'en cours', beneficiaire: bens[1]._id, bankAccounts: [ba3._id], createdBy: uid },
      { nom: 'Éducation & Insertion Professionnelle Jeunes', Beneficiary: 'GIZ', date_debut: new Date('2023-09-01'), date_fin: new Date('2027-08-31'), budget_conventionne: 1500000, numero_convention: 'GIZ/2023/MA-EDU-045', statut: 'en cours', beneficiaire: bens[5]._id, bankAccounts: [ba4._id, ba5._id], createdBy: uid },
      { nom: 'Agriculture Durable & Économie Sociale', Beneficiary: 'USAID Maroc', date_debut: new Date('2020-01-01'), date_fin: new Date('2023-12-31'), budget_conventionne: 4200000, numero_convention: 'USAID/MA/2020/AGR-112', statut: 'clôturé', beneficiaire: bens[4]._id, bankAccounts: [ba5._id, ba6._id], createdBy: uid },
    ]);
    const [p1, p2, p3, p4, p5] = projs;
    console.log(`? ${projs.length} projects`);

    // 6. Budget Lines
    const mkBL = async (pid, lines) => BudgetLine.insertMany(lines.map(l => ({ ...l, projectId: pid, createdBy: uid })));

    const blP1 = await mkBL(p1._id, [
      { code: 'P1-BL-001', intitule: 'Équipements de terrain', categoryId: C['Équipement']._id, budget_prevu: 350000 },
      { code: 'P1-BL-002', intitule: 'Salaires équipe projet', categoryId: C['Ressources Humaines']._id, budget_prevu: 620000 },
      { code: 'P1-BL-003', intitule: 'Déplacements & missions terrain', categoryId: C['Déplacements & Missions']._id, budget_prevu: 180000 },
      { code: 'P1-BL-004', intitule: 'Communication & visibilité EU', categoryId: C['Communication & Médias']._id, budget_prevu: 120000 },
      { code: 'P1-BL-005', intitule: 'Études & expertise technique', categoryId: C['Consulting & Expertise']._id, budget_prevu: 280000 },
      { code: 'P1-BL-006', intitule: 'Réserve imprévus (10%)', categoryId: C['Formation']._id, budget_prevu: 250000 },
    ]);
    const blP2 = await mkBL(p2._id, [
      { code: 'P2-BL-001', intitule: 'Forage & équipements hydrauliques', categoryId: C['Infrastructures']._id, budget_prevu: 1400000 },
      { code: 'P2-BL-002', intitule: 'Pose canalisations & réseaux', categoryId: C['Infrastructures']._id, budget_prevu: 800000 },
      { code: 'P2-BL-003', intitule: 'Supervision & contrôle qualité', categoryId: C['Consulting & Expertise']._id, budget_prevu: 350000 },
      { code: 'P2-BL-004', intitule: 'Sensibilisation communautaire', categoryId: C['Communication & Médias']._id, budget_prevu: 200000 },
      { code: 'P2-BL-005', intitule: 'Équipe gestion projet', categoryId: C['Ressources Humaines']._id, budget_prevu: 550000 },
      { code: 'P2-BL-006', intitule: 'Formation maintenanciers locaux', categoryId: C['Formation']._id, budget_prevu: 200000 },
    ]);
    const blP3 = await mkBL(p3._id, [
      { code: 'P3-BL-001', intitule: 'Matériel médical & équipements', categoryId: C['Équipement']._id, budget_prevu: 680000 },
      { code: 'P3-BL-002', intitule: 'Personnel médical contractuel', categoryId: C['Ressources Humaines']._id, budget_prevu: 750000 },
      { code: 'P3-BL-003', intitule: 'Réhabilitation centres de santé', categoryId: C['Infrastructures']._id, budget_prevu: 420000 },
      { code: 'P3-BL-004', intitule: 'Missions & déplacements médicaux', categoryId: C['Déplacements & Missions']._id, budget_prevu: 150000 },
      { code: 'P3-BL-005', intitule: 'Médicaments & consommables', categoryId: C['Équipement']._id, budget_prevu: 200000 },
    ]);
    const blP4 = await mkBL(p4._id, [
      { code: 'P4-BL-001', intitule: 'Formateurs & pédagogues', categoryId: C['Ressources Humaines']._id, budget_prevu: 420000 },
      { code: 'P4-BL-002', intitule: 'Matériel didactique & informatique', categoryId: C['Équipement']._id, budget_prevu: 280000 },
      { code: 'P4-BL-003', intitule: 'Programmes de formation certifiants', categoryId: C['Formation']._id, budget_prevu: 350000 },
      { code: 'P4-BL-004', intitule: 'Communication & plaidoyer', categoryId: C['Communication & Médias']._id, budget_prevu: 150000 },
      { code: 'P4-BL-005', intitule: 'Études impact & évaluation', categoryId: C['Consulting & Expertise']._id, budget_prevu: 300000 },
    ]);
    const blP5 = await mkBL(p5._id, [
      { code: 'P5-BL-001', intitule: 'Semences & intrants agricoles bio', categoryId: C['Équipement']._id, budget_prevu: 800000 },
      { code: 'P5-BL-002', intitule: 'Irrigation goutte-à-goutte', categoryId: C['Infrastructures']._id, budget_prevu: 1200000 },
      { code: 'P5-BL-003', intitule: 'Équipe agronomes terrain', categoryId: C['Ressources Humaines']._id, budget_prevu: 900000 },
      { code: 'P5-BL-004', intitule: 'Coopératives & économie sociale', categoryId: C['Consulting & Expertise']._id, budget_prevu: 500000 },
      { code: 'P5-BL-005', intitule: 'Communication & marketing produits', categoryId: C['Communication & Médias']._id, budget_prevu: 400000 },
      { code: 'P5-BL-006', intitule: 'Formations & renforcement capacités', categoryId: C['Formation']._id, budget_prevu: 400000 },
    ]);
    console.log('? Budget lines created');

    // 7. Journal Operations
    const allOps = []; let opNum = 1;
    const op = (pid, o) => allOps.push({ projectId: pid, numero_operation: `OP-${pad(opNum++)}`, journalType: 'BANQUE', statut: 'valide', createdBy: uid, debit: 0, credit: 0, ...o });

    // P1 — 3/4 tranches UE reçues (4ème en attente)
    op(p1._id, { date: new Date('2021-02-15'), libelle: 'Solde initial reporté – Compte BP2026', credit: 250000, source_financement: 'BUDGET_OFFICIEL', beneficiaire: 'Banque Populaire' });
    op(p1._id, { date: new Date('2021-04-01'), libelle: 'Tranche 1/4 – Convention EU/MA/2021/034-771', credit: 450000, source_financement: 'FINANCEMENT_EXTERNE', beneficiaire: 'Union Européenne DG NEAR', numero_piece: 'TRF-EU-001' });
    op(p1._id, { date: new Date('2022-01-10'), libelle: 'Tranche 2/4 – Convention EU/MA/2021/034-771', credit: 450000, source_financement: 'FINANCEMENT_EXTERNE', beneficiaire: 'Union Européenne DG NEAR', numero_piece: 'TRF-EU-002' });
    op(p1._id, { date: new Date('2023-03-20'), libelle: 'Tranche 3/4 – Convention EU/MA/2021/034-771', credit: 450000, source_financement: 'FINANCEMENT_EXTERNE', beneficiaire: 'Union Européenne DG NEAR', numero_piece: 'TRF-EU-003' });
    for (let i = 1; i <= 22; i++) { const bl = blP1[rnd(0, blP1.length - 1)]; op(p1._id, { date: randomDate(new Date('2021-05-01'), new Date('2024-06-30')), libelle: `Dépense P1-${i}: ${bl.intitule}`, debit: rnd(8000, 55000), ligne_budgetaire_id: bl._id, beneficiaire: ['Fournisseur Agadir SARL', 'Consultant RH', 'Transport Atlas', 'BTP Souss', 'Imprimerie Taroudant'][rnd(0, 4)] }); }

    // P2 — Convention complète WB (2/2 tranches)
    op(p2._id, { date: new Date('2022-06-15'), libelle: 'Tranche 1/2 – Don IDA Banque Mondiale', credit: 1750000, source_financement: 'FINANCEMENT_EXTERNE', beneficiaire: 'Banque Mondiale', numero_piece: 'WB-IDA-001' });
    op(p2._id, { date: new Date('2023-06-01'), libelle: 'Tranche 2/2 – Don IDA Banque Mondiale (solde)', credit: 1750000, source_financement: 'FINANCEMENT_EXTERNE', beneficiaire: 'Banque Mondiale', numero_piece: 'WB-IDA-002' });
    for (let i = 1; i <= 30; i++) { const bl = blP2[rnd(0, blP2.length - 1)]; op(p2._id, { date: randomDate(new Date('2022-07-01'), new Date('2025-04-30')), libelle: `Dépense P2-${i}: ${bl.intitule}`, debit: rnd(15000, 120000), ligne_budgetaire_id: bl._id, beneficiaire: ['Forage Maroc SA', 'Travaux Publics Atlas', 'Génie Civil Sud', 'OFPPT Formation', 'Plomberie Industrielle'][rnd(0, 4)] }); }

    // P3 — Tranche partielle AFD (1/3 seulement)
    op(p3._id, { date: new Date('2023-02-01'), libelle: 'Tranche 1/3 – Prêt AFD/2023/CMA-7201 (partiel)', credit: 800000, source_financement: 'FINANCEMENT_EXTERNE', beneficiaire: 'AFD France', numero_piece: 'AFD-CMA-T1' });
    for (let i = 1; i <= 18; i++) { const bl = blP3[rnd(0, blP3.length - 1)]; op(p3._id, { date: randomDate(new Date('2023-03-01'), new Date('2024-08-31')), libelle: `Dépense P3-${i}: ${bl.intitule}`, debit: rnd(10000, 65000), ligne_budgetaire_id: bl._id, beneficiaire: ['Médical Souss', 'Pharma Distribution', 'Construction Rural', 'Lab Analyse', 'Équip Médical MA'][rnd(0, 4)] }); }

    // P4 — AUCUNE tranche GIZ reçue — fonctionne sur soldes initiaux (BA4+BA5)
    op(p4._id, { date: new Date('2023-08-15'), libelle: 'Solde initial – Compte AWB (avant convention GIZ)', credit: 150000, source_financement: 'BUDGET_OFFICIEL', beneficiaire: 'Attijariwafa Bank' });
    op(p4._id, { date: new Date('2023-08-20'), libelle: 'Apport initial – Compte partagé BP Éco & Agri', credit: 80000, source_financement: 'BUDGET_OFFICIEL', beneficiaire: 'Banque Populaire' });
    for (let i = 1; i <= 14; i++) { const bl = blP4[rnd(0, blP4.length - 1)]; op(p4._id, { date: randomDate(new Date('2023-09-01'), new Date('2024-07-31')), libelle: `Dépense P4-${i}: ${bl.intitule}`, debit: rnd(5000, 35000), ligne_budgetaire_id: bl._id, beneficiaire: ['Centre Formation OFPPT', 'Consultant Insertion', 'Imprimerie Édu', 'Logistique Souss', 'Formateur Freelance'][rnd(0, 4)] }); }

    // P5 — Clôturé — USAID complet (3/3) + gros solde initial (BA5+BA6 partagé avec P4)
    op(p5._id, { date: new Date('2019-12-20'), libelle: 'Solde initial pré-projet – Transfert USAID', credit: 500000, source_financement: 'BUDGET_OFFICIEL', beneficiaire: 'USAID Maroc' });
    op(p5._id, { date: new Date('2020-02-01'), libelle: 'Tranche 1/3 – Programme USAID/MA/2020/AGR-112', credit: 1400000, source_financement: 'FINANCEMENT_EXTERNE', beneficiaire: 'USAID Maroc', numero_piece: 'USAID-AGR-T1' });
    op(p5._id, { date: new Date('2021-04-15'), libelle: 'Tranche 2/3 – Programme USAID/MA/2020/AGR-112', credit: 1400000, source_financement: 'FINANCEMENT_EXTERNE', beneficiaire: 'USAID Maroc', numero_piece: 'USAID-AGR-T2' });
    op(p5._id, { date: new Date('2022-07-30'), libelle: 'Tranche 3/3 – Programme USAID/MA/2020/AGR-112 (final)', credit: 1400000, source_financement: 'FINANCEMENT_EXTERNE', beneficiaire: 'USAID Maroc', numero_piece: 'USAID-AGR-T3' });
    for (let i = 1; i <= 45; i++) { const bl = blP5[rnd(0, blP5.length - 1)]; op(p5._id, { date: randomDate(new Date('2020-02-15'), new Date('2023-12-15')), libelle: `Dépense P5-${i}: ${bl.intitule}`, debit: rnd(12000, 90000), ligne_budgetaire_id: bl._id, beneficiaire: ['Coopérative Agri Taroudant', 'Système Irrigation SARL', 'Semences Bio Atlas', 'Formation Agro OFPPT', 'Transport Rural Souss', 'Consultant Agro-économiste'][rnd(0, 5)] }); }

    allOps.sort((a, b) => new Date(a.date) - new Date(b.date));
    await JournalOperation.insertMany(allOps);
    console.log(`? ${allOps.length} operations inserted`);

    console.log('\n----------------------------------------------------------');
    console.log('  ?  SEEDING COMPLETE');
    console.log('----------------------------------------------------------');
    console.log('  ??  admin01@example.com  /  Password123');
    console.log('  ??  13 Beneficiarys (Beneficiarys + partenaires)');
    console.log('  ??   6 Bank Accounts');
    console.log('  ??   5 Projects:');
    console.log('       P1 – Aménagement Territorial  ? BA1  (250k initial + 3/4 tranches UE)');
    console.log('       P2 – Eau Potable               ? BA2  (0 initial  + conv. WB complète)');
    console.log('       P3 – Santé Rurale              ? BA3  (0 initial  + partiel AFD 1/3)');
    console.log('       P4 – Éducation & Insertion     ? BA4+BA5 (soldes initiaux, 0 tranche GIZ)');
    console.log('       P5 – Agriculture Durable       ? BA5+BA6 (clôturé, USAID 3/3 complet)');
    console.log('       ??  BA5 est partagé entre P4 et P5 (shared account)');
    console.log(`  ??  ${allOps.length} Operations`);
    console.log('----------------------------------------------------------\n');
    process.exit(0);
  } catch (err) {
    console.error('?', err.message);
    console.error(err.stack);
    process.exit(1);
  }
};

seedData();
