const mongoose = require('mongoose');
require('dotenv').config();

const BudgetLine = require('../modules/finance/models/BudgetLine');
const JournalOperation = require('../modules/finance/models/JournalOperation');
const Project = require('../modules/projects/models/Project');
const User = require('../modules/users/models/User');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ez_kra';

const PROJECT_ID = '6a96d589b7a222076bc8b809';

const budgetStructure = [
  { code: '1', intitule: 'Ressources humaines', budget_prevu: 265000 },
  { code: '2', intitule: 'Voyage du personnel', budget_prevu: 72000 },
  { code: '3', intitule: 'Equipement et fournitures', budget_prevu: 6400 },
  { code: '4.1', intitule: 'Activité 1', budget_prevu: 148300 },
  { code: '4.2', intitule: 'Activité 2', budget_prevu: 157800 },
  { code: '4.3', intitule: 'Activité 3', budget_prevu: 169800 },
  { code: '5', intitule: 'Informations et Promotion', budget_prevu: 0 },
  { code: '6', intitule: 'Autres dépenses pour le déroulement du projet', budget_prevu: 22900 },
];

const operationsData = [
  // Ligne 1
  { code: '1', libelle: '1.1.1 Coordinateur/chargé de projet', debit: 117000 },
  { code: '1', libelle: '1.1.2 Responsable administratif', debit: 91000 },
  { code: '1', libelle: '1.2.1 Direction Générale', debit: 48000 },
  { code: '1', libelle: '1.2.2 Chargé de COM', debit: 9000 },
  // Ligne 2
  { code: '2', libelle: '2.1.1 Frais de déplacements et perdiem', debit: 0 },
  { code: '2', libelle: '2.2.1 Perdiem forfaitaires pour les missions (Restauration 200 dhs/j et hébergement 400 dhs/j pour l’équipe de projet)', debit: 43200 },
  { code: '2', libelle: '2.2.2 Remboursements des frais des missions (Allocation de la voiture, Gazoil et Autorout...)', debit: 28800 },
  // Ligne 3
  { code: '3', libelle: '3.1 Equipement informatique (Antivirus, mailing)', debit: 1400 },
  { code: '3', libelle: '3.2 Equipement bureautique (écran, clavier et souris, disque externe)', debit: 5000 },
  // Ligne 4.1
  { code: '4.1', libelle: '4.1.1 Restauration et hébergement pour les participantes à la formation', debit: 56000 },
  { code: '4.1', libelle: '4.1.2 Elaboration participative de la stratégie nationale de plaidoyer', debit: 0 },
  { code: '4.1', libelle: '4.1.3 Accompagnement dans la mise en œuvre de la stratégie de plaidoyer', debit: 21600 },
  { code: '4.1', libelle: '4.1.4 Organisation de dialogue multi-acteurs National (Rabat)', debit: 30000 },
  { code: '4.1', libelle: '4.1.5 Consultant expert formateur/modérateur/animateur', debit: 40700 },
  // Ligne 4.2
  { code: '4.2', libelle: '4.2.1 Restauration atelier stratégique', debit: 22000 },
  { code: '4.2', libelle: '4.2.2 Hébergement atelier stratégique', debit: 32400 },
  { code: '4.2', libelle: '4.2.3 Remboursement participantes pour le déplacement-atelier stratégique', debit: 16600 },
  { code: '4.2', libelle: '4.2.4 Développement espace numérique collaboratif (développement + hébergement)', debit: 37800 },
  { code: '4.2', libelle: '4.2.5 Consultant expert formateur', debit: 49000 },
  // Ligne 4.3
  { code: '4.3', libelle: '4.3.1 Restauration pour formation : montage de projets, fundraising, financement', debit: 22000 },
  { code: '4.3', libelle: '4.3.2 Hébergement participantes à la formation : montage de projets, fundraising, financement', debit: 64800 },
  { code: '4.3', libelle: '4.3.3 Remboursement déplacement participantes à la formation : montage de projets, fundraising, financement', debit: 15500 },
  { code: '4.3', libelle: '4.3.4 Elaboration du guide des bailleurs (contenu + graphisme)', debit: 15500 },
  { code: '4.3', libelle: '4.3.5 Organisation d’un webinaire national', debit: 20000 },
  { code: '4.3', libelle: '4.3.6 Consultant expert formateur', debit: 32000 },
  // Ligne 5
  { code: '5', libelle: '5.1.1 Etudes/Recherche', debit: 0 },
  { code: '5', libelle: '5.1.2 Guides', debit: 0 },
  { code: '5', libelle: '5.1.3 Manuels de procédures', debit: 0 },
  { code: '5', libelle: '5.2.1 Articles promotionnels (T-shirts, ...)', debit: 0 },
  { code: '5', libelle: '5.2.2 Supports (CD, brochures, films, ...)', debit: 0 },
  { code: '5', libelle: '5.2.3 Communiqué de presse', debit: 0 },
  { code: '5', libelle: '5.2.4 Communication numérique sur ...', debit: 0 },
  // Ligne 6
  { code: '6', libelle: '6.1.1 Impression pour les 3 activités', debit: 8500 },
  { code: '6', libelle: '6.1.2 Consommables - fournitures de bureau', debit: 6000 },
  { code: '6', libelle: '6.1.3 Autres services (tél/fax, électricité/chauffage, maintenance)', debit: 6000 },
  { code: '6', libelle: '6.1.4 Services financiers (frais bancaires, etc.)', debit: 2400 },
];

const seedBudgetsAndOperations = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    // Vérifier si le projet existe
    const project = await Project.findById(PROJECT_ID);
    if (!project) {
      console.log(`Le projet avec ID ${PROJECT_ID} n'existe pas.`);
      process.exit(1);
    }

    // Supprimer les lignes budgétaires existantes pour CE projet
    await BudgetLine.deleteMany({ projectId: PROJECT_ID });
    console.log(`Lignes budgétaires existantes supprimées pour le projet ${PROJECT_ID}.`);

    // Supprimer les opérations existantes pour CE projet
    await JournalOperation.deleteMany({ projectId: PROJECT_ID });
    console.log(`Opérations existantes supprimées pour le projet ${PROJECT_ID}.`);

    // 1. Créer les lignes budgétaires (Catégories principales uniquement)
    const budgetLinesMap = {};
    for (const b of budgetStructure) {
      const createdLine = await BudgetLine.create({
        projectId: PROJECT_ID,
        code: b.code,
        intitule: b.intitule,
        budget_prevu: b.budget_prevu,
        depenses_reelles: 0,
        recettes_reelles: 0,
      });
      budgetLinesMap[b.code] = createdLine._id;
    }
    console.log(`Création de ${budgetStructure.length} Lignes Budgétaires terminée.`);

    // 2. Créer les opérations
    let opIndex = 1;
    let depensesCount = 0;
    
    // Find an admin user
    const adminUser = await User.findOne({ role: 'admin' }) || await User.findOne();
    const adminUserId = adminUser ? adminUser._id : new mongoose.Types.ObjectId();

    for (const op of operationsData) {
      const budgetLineId = budgetLinesMap[op.code];
      
      // Seulement si le débit est > 0, on crée une opération (ou même pour 0 si on veut la trace)
      // On va les créer toutes pour avoir la trace.
      
      const numero_operation = `OP-DE-${new Date().getFullYear()}-${String(opIndex).padStart(5, '0')}`;
      
      await JournalOperation.create({
        projectId: PROJECT_ID,
        journalType: 'BANQUE',
        date: new Date(),
        numero_operation,
        libelle: op.libelle,
        debit: op.debit,
        credit: 0,
        statut: 'valide',
        ligne_budgetaire_id: budgetLineId,
        source_financement: 'BUDGET_OFFICIEL',
        createdBy: adminUserId,
      });
      
      // Mettre à jour le solde de la ligne budgétaire associée
      await BudgetLine.findByIdAndUpdate(budgetLineId, {
        $inc: { depenses_reelles: op.debit }
      });

      opIndex++;
      depensesCount++;
    }

    console.log(`Succès ! ${depensesCount} Opérations (dépenses) créées et affectées aux Lignes Budgétaires.`);
    process.exit(0);
  } catch (error) {
    console.error('Erreur :', error);
    process.exit(1);
  }
};

seedBudgetsAndOperations();
