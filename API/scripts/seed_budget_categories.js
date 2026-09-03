const mongoose = require('mongoose');
require('dotenv').config();

const BudgetLine = require('../modules/finance/models/BudgetLine');
const Project = require('../modules/projects/models/Project');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ez_kra';

const PROJECT_ID = '6a96caf0986b3a52e23bae60';

const budgetStructure = [
  {
    code: '1',
    intitule: 'Ressources humaines',
    budget_prevu: 265000,
    subcategories: [
      { code: '1.1.1', intitule: 'Coordinateur/chargé de projet', budget_prevu: 117000 },
      { code: '1.1.2', intitule: 'Responsable administratif', budget_prevu: 91000 },
      { code: '1.2.1', intitule: 'Direction Générale', budget_prevu: 48000 },
      { code: '1.2.2', intitule: 'Chargé de COM', budget_prevu: 9000 },
    ]
  },
  {
    code: '2',
    intitule: 'Voyage du personnel',
    budget_prevu: 72000,
    subcategories: [
      { code: '2.1.1', intitule: 'Frais de déplacements et perdiem', budget_prevu: 0 },
      { code: '2.2.1', intitule: 'Perdiem forfaitaires pour les missions (Restauration 200 dhs/j et hébergement 400 dhs/j pour l’équipe de projet)', budget_prevu: 43200 },
      { code: '2.2.2', intitule: 'Remboursements des frais des missions (Allocation de la voiture, Gazoil et Autorout...)', budget_prevu: 28800 },
    ]
  },
  {
    code: '3',
    intitule: 'Equipement et fournitures',
    budget_prevu: 6400,
    subcategories: [
      { code: '3.1', intitule: 'Equipement informatique (Antivirus, mailing)', budget_prevu: 1400 },
      { code: '3.2', intitule: 'Equipement bureautique (écran, clavier et souris, disque externe)', budget_prevu: 5000 },
    ]
  },
  {
    code: '4.1',
    intitule: 'Activité 1',
    budget_prevu: 148300,
    subcategories: [
      { code: '4.1.1', intitule: 'Restauration et hébergement pour les participantes à la formation', budget_prevu: 56000 },
      { code: '4.1.2', intitule: 'Elaboration participative de la stratégie nationale de plaidoyer', budget_prevu: 0 },
      { code: '4.1.3', intitule: 'Accompagnement dans la mise en œuvre de la stratégie de plaidoyer', budget_prevu: 21600 },
      { code: '4.1.4', intitule: 'Organisation de dialogue multi-acteurs National (Rabat)', budget_prevu: 30000 },
      { code: '4.1.5', intitule: 'Consultant expert formateur/modérateur/animateur', budget_prevu: 40700 },
    ]
  },
  {
    code: '4.2',
    intitule: 'Activité 2',
    budget_prevu: 157800,
    subcategories: [
      { code: '4.2.1', intitule: 'Restauration atelier stratégique', budget_prevu: 22000 },
      { code: '4.2.2', intitule: 'Hébergement atelier stratégique', budget_prevu: 32400 },
      { code: '4.2.3', intitule: 'Remboursement participantes pour le déplacement-atelier stratégique', budget_prevu: 16600 },
      { code: '4.2.4', intitule: 'Développement espace numérique collaboratif (développement + hébergement)', budget_prevu: 37800 },
      { code: '4.2.5', intitule: 'Consultant expert formateur', budget_prevu: 49000 },
    ]
  },
  {
    code: '4.3',
    intitule: 'Activité 3',
    budget_prevu: 169800,
    subcategories: [
      { code: '4.3.1', intitule: 'Restauration pour formation : montage de projets, fundraising, financement', budget_prevu: 22000 },
      { code: '4.3.2', intitule: 'Hébergement participantes à la formation : montage de projets, fundraising, financement', budget_prevu: 64800 },
      { code: '4.3.3', intitule: 'Remboursement déplacement participantes à la formation : montage de projets, fundraising, financement', budget_prevu: 15500 },
      { code: '4.3.4', intitule: 'Elaboration du guide des bailleurs (contenu + graphisme)', budget_prevu: 15500 },
      { code: '4.3.5', intitule: 'Organisation d’un webinaire national', budget_prevu: 20000 },
      { code: '4.3.6', intitule: 'Consultant expert formateur', budget_prevu: 32000 },
    ]
  },
  {
    code: '5',
    intitule: 'Informations et Promotion',
    budget_prevu: 0,
    subcategories: [
      { code: '5.1.1', intitule: 'Etudes/Recherche', budget_prevu: 0 },
      { code: '5.1.2', intitule: 'Guides', budget_prevu: 0 },
      { code: '5.1.3', intitule: 'Manuels de procédures', budget_prevu: 0 },
      { code: '5.2.1', intitule: 'Articles promotionnels (T-shirts, ...)', budget_prevu: 0 },
      { code: '5.2.2', intitule: 'Supports (CD, brochures, films, ...)', budget_prevu: 0 },
      { code: '5.2.3', intitule: 'Communiqué de presse', budget_prevu: 0 },
      { code: '5.2.4', intitule: 'Communication numérique sur ...', budget_prevu: 0 },
    ]
  },
  {
    code: '6',
    intitule: 'Autres dépenses pour le déroulement du projet',
    budget_prevu: 22900,
    subcategories: [
      { code: '6.1.1', intitule: 'Impression pour les 3 activités', budget_prevu: 8500 },
      { code: '6.1.2', intitule: 'Consommables - fournitures de bureau', budget_prevu: 6000 },
      { code: '6.1.3', intitule: 'Autres services (tél/fax, électricité/chauffage, maintenance)', budget_prevu: 6000 },
      { code: '6.1.4', intitule: 'Services financiers (frais bancaires, etc.)', budget_prevu: 2400 },
    ]
  }
];

const seedBudgets = async () => {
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

    let mainCategoriesCount = 0;
    let subCategoriesCount = 0;

    for (const mainCat of budgetStructure) {
      // Créer la catégorie principale
      const parentLine = await BudgetLine.create({
        projectId: PROJECT_ID,
        code: mainCat.code,
        intitule: mainCat.intitule,
        budget_prevu: mainCat.budget_prevu,
        parentId: null, // C'est une catégorie principale
      });
      mainCategoriesCount++;

      // Créer les sous-catégories associées
      if (mainCat.subcategories && mainCat.subcategories.length > 0) {
        const subCatsData = mainCat.subcategories.map(subCat => ({
          projectId: PROJECT_ID,
          code: subCat.code,
          intitule: subCat.intitule,
          budget_prevu: subCat.budget_prevu,
          parentId: parentLine._id,
        }));
        await BudgetLine.insertMany(subCatsData);
        subCategoriesCount += subCatsData.length;
      }
    }

    console.log(`Succès ! ${mainCategoriesCount} catégories principales et ${subCategoriesCount} sous-catégories créées.`);
    process.exit(0);
  } catch (error) {
    console.error('Erreur :', error);
    process.exit(1);
  }
};

seedBudgets();
