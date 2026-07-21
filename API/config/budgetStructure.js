module.exports = {
  getBudgetSections: () => [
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
  ]
};
