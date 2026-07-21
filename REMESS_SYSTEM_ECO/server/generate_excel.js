const ExcelJS = require('exceljs');
const path = require('path');

const budgetLines = [
  "1.1.1 Coordinateur/chargé de projet",
  "1.1.2 Responsable admin/finance",
  "1.2.1 Directrice Générale (bénévole)",
  "1.2.2 Chargé de COM (bénévole)",
  "2.2.1 Perdiem forfaitaires (Restauration et hébergement)",
  "2.2.2 Remboursements des frais des missions",
  "3.1 Equipement informatique (Antivirus, mailing)",
  "3.2 Equipement bureautique (ecran, clavier, souris, disque externe)",
  "4.1.1 Restauration et hébergement formation plaidoyer",
  "4.1.3 Accompagnement mise en œuvre stratégie plaidoyer",
  "4.1.4 Organisation dialogue multi-acteurs National (Rabat)",
  "4.1.5 Consultant/expert/formateur/modérateur/animateur",
  "4.2.1 Restauration atelier stratégique",
  "4.2.2 Hébergement atelier stratégique",
  "4.2.3 Remboursement déplacement participantes - atelier stratégique",
  "4.2.4 Développement espace numérique collaboratif",
  "4.2.5 Consultant expert formateur (Act.2)",
  "4.3.1 Restauration formation montage projets/fundraising",
  "4.3.2 Hébergement formation montage projets/fundraising",
  "4.3.3 Remboursement déplacement formation montage projets",
  "4.3.4 Élaboration du guide des bailleurs",
  "4.3.5 Organisation webinaire national",
  "4.3.6 Consultant expert formateur (Act.3)",
  "6.1.1 Impression pour les 3 activités",
  "6.1.2 Consommables - fournitures de bureau",
  "6.1.3 Autres services (tél/fax, électricité, maintenance)",
  "6.1.4 Services financiers (frais bancaires, etc)"
];

const budgetData = [
  { code: '1.1.1', libelle: 'Coordinateur/chargé de projet', unite: 'Mois', nbre: 14, cout: 9000, total: 117000 },
  { code: '1.1.2', libelle: 'Responsable admin/finance', unite: 'Mois', nbre: 14, cout: 7000, total: 91000 },
  { code: '1.2.1', libelle: 'Directrice Générale (bénévole)', unite: 'Forfait', nbre: 1, cout: 48000, total: 48000 },
  { code: '1.2.2', libelle: 'Chargé de COM (bénévole)', unite: 'Forfait', nbre: 1, cout: 9000, total: 9000 },
  { code: '2.2.1', libelle: 'Perdiem forfaitaires (Restauration et hébergement)', unite: 'Jour', nbre: 72, cout: 600, total: 43200 },
  { code: '2.2.2', libelle: 'Remboursements des frais des missions', unite: 'Forfait', nbre: 1, cout: 28800, total: 28800 },
  { code: '3.1', libelle: 'Equipement informatique (Antivirus, mailing)', unite: 'Forfait', nbre: 1, cout: 1400, total: 1400 },
  { code: '3.2', libelle: 'Equipement bureautique (ecran, clavier, souris, disque externe)', unite: 'Forfait', nbre: 1, cout: 5000, total: 5000 },
  { code: '4.1.1', libelle: 'Restauration et hébergement formation plaidoyer', unite: 'Personne', nbre: 20, cout: 2800, total: 56000 },
  { code: '4.1.3', libelle: 'Accompagnement mise en œuvre stratégie plaidoyer', unite: 'Forfait', nbre: 1, cout: 21600, total: 21600 },
  { code: '4.1.4', libelle: 'Organisation dialogue multi-acteurs National (Rabat)', unite: 'Forfait', nbre: 1, cout: 30000, total: 30000 },
  { code: '4.1.5', libelle: 'Consultant/expert/formateur/modérateur/animateur', unite: 'J/H', nbre: 1, cout: 40700, total: 40700 },
  { code: '4.2.1', libelle: 'Restauration atelier stratégique', unite: 'Forfait', nbre: 1, cout: 22000, total: 22000 },
  { code: '4.2.2', libelle: 'Hébergement atelier stratégique', unite: 'Forfait', nbre: 1, cout: 32400, total: 32400 },
  { code: '4.2.3', libelle: 'Remboursement déplacement participantes - atelier stratégique', unite: 'Forfait', nbre: 1, cout: 16600, total: 16600 },
  { code: '4.2.4', libelle: 'Développement espace numérique collaboratif', unite: 'Forfait', nbre: 1, cout: 37800, total: 37800 },
  { code: '4.2.5', libelle: 'Consultant expert formateur (Act.2)', unite: 'Forfait', nbre: 1, cout: 49000, total: 49000 },
  { code: '4.3.1', libelle: 'Restauration formation montage projets/fundraising', unite: 'Forfait', nbre: 1, cout: 22000, total: 22000 },
  { code: '4.3.2', libelle: 'Hébergement formation montage projets/fundraising', unite: 'Forfait', nbre: 1, cout: 64800, total: 64800 },
  { code: '4.3.3', libelle: 'Remboursement déplacement formation montage projets', unite: 'Forfait', nbre: 1, cout: 15500, total: 15500 },
  { code: '4.3.4', libelle: 'Élaboration du guide des bailleurs', unite: 'Forfait', nbre: 1, cout: 15500, total: 15500 },
  { code: '4.3.5', libelle: 'Organisation webinaire national', unite: 'Forfait', nbre: 1, cout: 20000, total: 20000 },
  { code: '4.3.6', libelle: 'Consultant expert formateur (Act.3)', unite: 'Forfait', nbre: 1, cout: 32000, total: 32000 },
  { code: '6.1.1', libelle: 'Impression pour les 3 activités', unite: 'Forfait', nbre: 1, cout: 8500, total: 8500 },
  { code: '6.1.2', libelle: 'Consommables - fournitures de bureau', unite: 'Forfait', nbre: 1, cout: 6000, total: 6000 },
  { code: '6.1.3', libelle: 'Autres services (tél/fax, électricité, maintenance)', unite: 'Forfait', nbre: 1, cout: 6000, total: 6000 },
  { code: '6.1.4', libelle: 'Services financiers (frais bancaires, etc)', unite: 'Forfait', nbre: 1, cout: 2400, total: 2400 }
];

async function generateExcel() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'REMESS System';
  wb.created = new Date();

  // -------------------------------------------------------------
  // 1. INSTRUCTIONS
  // -------------------------------------------------------------
  const shInst = wb.addWorksheet('Instructions', { properties: { tabColor: { argb: 'FF00B050' } } });
  shInst.getColumn('A').width = 80;
  shInst.getCell('A1').value = 'GUIDE D\'UTILISATION DU FICHIER DE SUIVI FINANCIER AMUSSU';
  shInst.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } };
  shInst.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0070C0' } };
  shInst.getCell('A3').value = '1. SAISIE DES DÉPENSES EN ESPÈCES';
  shInst.getCell('A3').font = { bold: true, size: 12 };
  shInst.getCell('A4').value = 'Rendez-vous sur la feuille "Journal de Caisse". Saisissez le solde d\'ouverture en haut. Remplissez ensuite chaque ligne (Date, Pièce, Libellé, Bénéficiaire, Montant, Ligne budgétaire). L\'année et le mois se calculent automatiquement. Le Solde de caisse est mis à jour en temps réel.';
  shInst.getCell('A6').value = '2. SAISIE DES OPÉRATIONS BANCAIRES';
  shInst.getCell('A6').font = { bold: true, size: 12 };
  shInst.getCell('A7').value = 'Rendez-vous sur la feuille "Journal de Banque". Saisissez le solde initial. Renseignez les sorties dans la colonne "Débit" et les entrées (ex: subventions) dans "Crédit". Le solde bancaire cumulé s\'ajuste automatiquement.';
  shInst.getCell('A9').value = '3. RAPPORT FINANCIER AUTOMATIQUE';
  shInst.getCell('A9').font = { bold: true, size: 12 };
  shInst.getCell('A10').value = 'La feuille "Rapport Financier" ne nécessite AUCUNE saisie manuelle (sauf les explications d\'écart). Elle regroupe automatiquement les dépenses du Journal de Caisse et du Journal de Banque selon la rubrique budgétaire sélectionnée (grâce aux formules SOMME.SI).';
  shInst.getCell('A12').value = '4. EXEMPLES DE PROJETS';
  shInst.getCell('A12').font = { bold: true, size: 12 };
  shInst.getCell('A13').value = 'Des jeux de données fictives (Projet 1, 2 et 3) ont été créés pour démontrer le fonctionnement des formules et de la centralisation des données dans les rapports respectifs. Vous pouvez vous en inspirer.';

  // -------------------------------------------------------------
  // 2. DATA LISTES
  // -------------------------------------------------------------
  const shData = wb.addWorksheet('Data_Listes', { state: 'hidden' });
  shData.getCell('A1').value = 'Lignes Budgétaires';
  budgetLines.forEach((l, i) => { shData.getCell(`A${i+2}`).value = l; });
  const validationRange = `Data_Listes!$A$2:$A$${budgetLines.length + 1}`;
  
  shData.getCell('C1').value = 'Modes de paiement';
  ['Virement', 'Chèque', 'Prélèvement', 'Mise à disposition', 'Espèces'].forEach((l, i) => { shData.getCell(`C${i+2}`).value = l; });

  shData.getCell('E1').value = 'Oui/Non';
  shData.getCell('E2').value = 'Oui';
  shData.getCell('E3').value = 'Non';

  // -------------------------------------------------------------
  // HELPER FUNCTIONS
  // -------------------------------------------------------------
  const headerFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
  const headerFont = { color: { argb: 'FFFFFFFF' }, bold: true };
  const moneyFormat = '#,##0.00 "MAD"';

  function createJournalCaisse(sh) {
    sh.views = [{ state: 'frozen', ySplit: 5 }];
    sh.properties.tabColor = { argb: 'FFF2A500' };

    sh.getCell('A1').value = 'JOURNAL DE CAISSE';
    sh.getCell('A1').font = { bold: true, size: 14 };
    sh.getCell('L2').value = 'Solde d\'ouverture de caisse :';
    sh.getCell('L2').font = { bold: true };
    sh.getCell('M2').value = 0;
    sh.getCell('M2').numFmt = moneyFormat;
    sh.getCell('M2').font = { bold: true };

    const headers = ['Année', 'Mois', 'Date', 'N° Pièce', 'Libellé (Tiers / Description)', 'Bénéficiaire', 'Montant MAD', 'Ligne budgétaire', 'Activité', 'Financeur', 'Mode de paiement', 'Justificatif', 'Solde Caisse (cumulé)', 'Observations'];
    const cols = [8, 8, 12, 12, 40, 20, 15, 45, 15, 15, 15, 12, 20, 30];
    
    headers.forEach((h, i) => {
      const cell = sh.getCell(5, i + 1);
      cell.value = h;
      cell.fill = headerFill;
      cell.font = headerFont;
      cell.alignment = { horizontal: 'center' };
      sh.getColumn(i + 1).width = cols[i];
    });

    for(let r = 6; r <= 105; r++) {
      sh.getCell(`A${r}`).value = { formula: `IF(C${r}<>"", YEAR(C${r}), "")`, result: '' };
      sh.getCell(`B${r}`).value = { formula: `IF(C${r}<>"", MONTH(C${r}), "")`, result: '' };
      sh.getCell(`C${r}`).numFmt = 'dd/mm/yyyy';
      sh.getCell(`G${r}`).numFmt = moneyFormat;
      sh.getCell(`M${r}`).numFmt = moneyFormat;
      
      // Cumulative balance formula
      if (r === 6) {
        sh.getCell(`M${r}`).value = { formula: `IF(C${r}<>"", M2-G${r}, "")`, result: '' };
      } else {
        sh.getCell(`M${r}`).value = { formula: `IF(C${r}<>"", M${r-1}-G${r}, "")`, result: '' };
      }
      
      // Conditional formatting for negative balance
      sh.addConditionalFormatting({
        ref: `M${r}`,
        rules: [
          { type: 'cellIs', operator: 'lessThan', formulae: ['0'], style: { font: { color: { argb: 'FFFF0000' } } } }
        ]
      });

      // Data validation
      sh.getCell(`H${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: [`${validationRange}`] };
      sh.getCell(`K${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Espèces"'] };
      sh.getCell(`K${r}`).value = 'Espèces';
      sh.getCell(`L${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ['Data_Listes!$E$2:$E$3'] };
    }

    // Totals row
    sh.getCell('F107').value = 'Total des sorties :';
    sh.getCell('F107').font = { bold: true };
    sh.getCell('G107').value = { formula: 'SUM(G6:G105)', result: 0 };
    sh.getCell('G107').numFmt = moneyFormat;
    sh.getCell('G107').font = { bold: true };
    
    sh.getCell('L107').value = 'Solde de clôture :';
    sh.getCell('L107').font = { bold: true };
    sh.getCell('M107').value = { formula: 'M2-G107', result: 0 };
    sh.getCell('M107').numFmt = moneyFormat;
    sh.getCell('M107').font = { bold: true };
  }

  function createJournalBanque(sh) {
    sh.views = [{ state: 'frozen', ySplit: 5 }];
    sh.properties.tabColor = { argb: 'FF0070C0' };

    sh.getCell('A1').value = 'JOURNAL DE BANQUE';
    sh.getCell('A1').font = { bold: true, size: 14 };
    sh.getCell('N2').value = 'Solde d\'ouverture bancaire :';
    sh.getCell('N2').font = { bold: true };
    sh.getCell('O2').value = 0;
    sh.getCell('O2').numFmt = moneyFormat;
    sh.getCell('O2').font = { bold: true };

    const headers = ['Année', 'Mois', 'Date', 'N° Pièce', 'Libellé (Tiers / Description)', 'Bénéficiaire', 'Réf virement/chèque', 'Débit (Sortie)', 'Crédit (Entrée)', 'Ligne budgétaire', 'Activité', 'Financeur', 'Mode de paiement', 'Tranche', 'Solde bancaire', 'Rapproché', 'Observations'];
    const cols = [8, 8, 12, 12, 40, 20, 18, 15, 15, 45, 15, 15, 15, 10, 20, 12, 30];
    
    headers.forEach((h, i) => {
      const cell = sh.getCell(5, i + 1);
      cell.value = h;
      cell.fill = headerFill;
      cell.font = headerFont;
      cell.alignment = { horizontal: 'center' };
      sh.getColumn(i + 1).width = cols[i];
    });

    for(let r = 6; r <= 105; r++) {
      sh.getCell(`A${r}`).value = { formula: `IF(C${r}<>"", YEAR(C${r}), "")`, result: '' };
      sh.getCell(`B${r}`).value = { formula: `IF(C${r}<>"", MONTH(C${r}), "")`, result: '' };
      sh.getCell(`C${r}`).numFmt = 'dd/mm/yyyy';
      sh.getCell(`H${r}`).numFmt = moneyFormat;
      sh.getCell(`I${r}`).numFmt = moneyFormat;
      sh.getCell(`O${r}`).numFmt = moneyFormat;
      
      // Cumulative balance formula (Opening + Credit - Debit)
      if (r === 6) {
        sh.getCell(`O${r}`).value = { formula: `IF(C${r}<>"", O2+I${r}-H${r}, "")`, result: '' };
      } else {
        sh.getCell(`O${r}`).value = { formula: `IF(C${r}<>"", O${r-1}+I${r}-H${r}, "")`, result: '' };
      }
      
      // Conditional formatting for negative balance
      sh.addConditionalFormatting({
        ref: `O${r}`,
        rules: [
          { type: 'cellIs', operator: 'lessThan', formulae: ['0'], style: { font: { color: { argb: 'FFFF0000' } } } }
        ]
      });

      // Data validation
      sh.getCell(`J${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: [`${validationRange}`] };
      sh.getCell(`M${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ['Data_Listes!$C$2:$C$6'] };
      sh.getCell(`P${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ['Data_Listes!$E$2:$E$3'] };
    }

    // Totals row
    sh.getCell('G107').value = 'Totaux :';
    sh.getCell('G107').font = { bold: true };
    sh.getCell('H107').value = { formula: 'SUM(H6:H105)', result: 0 };
    sh.getCell('H107').numFmt = moneyFormat;
    sh.getCell('H107').font = { bold: true };
    sh.getCell('I107').value = { formula: 'SUM(I6:I105)', result: 0 };
    sh.getCell('I107').numFmt = moneyFormat;
    sh.getCell('I107').font = { bold: true };
    
    sh.getCell('N107').value = 'Solde de clôture :';
    sh.getCell('N107').font = { bold: true };
    sh.getCell('O107').value = { formula: 'O2+I107-H107', result: 0 };
    sh.getCell('O107').numFmt = moneyFormat;
    sh.getCell('O107').font = { bold: true };
  }

  function createRapport(sh, caisseName, banqueName) {
    sh.views = [{ state: 'frozen', ySplit: 5 }];
    sh.properties.tabColor = { argb: 'FF8064A2' };

    sh.getCell('A1').value = 'RAPPORT FINANCIER D\'EXÉCUTION DU BUDGET';
    sh.getCell('A1').font = { bold: true, size: 14 };

    const headers = ['Code', 'Libellé de la dépense', 'Unité', 'Nbr Unités', 'Coût unitaire (MAD)', 'Coût total budgétisé', 'Dépenses Caisse (MAD)', 'Dépenses Banque (MAD)', 'Total Dépenses', 'Écart', '% Consommé', 'Explication de l\'écart'];
    const cols = [10, 45, 12, 12, 18, 20, 20, 20, 20, 18, 12, 35];
    
    headers.forEach((h, i) => {
      const cell = sh.getCell(5, i + 1);
      cell.value = h;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF5B9BD5' } };
      cell.font = headerFont;
      cell.alignment = { horizontal: 'center', wrapText: true };
      sh.getColumn(i + 1).width = cols[i];
    });

    const groups = [
      { 
        title: '1. Ressources humaines', 
        items: [
          { sub: '1.1 Personnel salarié', keys: ['1.1.1', '1.1.2'] },
          { sub: '1.2 Bénévoles', keys: ['1.2.1', '1.2.2'] }
        ] 
      },
      { 
        title: '2. Voyages du personnel', 
        items: [
          { sub: '2.2 Allocations journalières', keys: ['2.2.1', '2.2.2'] }
        ] 
      },
      { 
        title: '3. Équipements', 
        items: [
          { sub: '3. Équipement et fournitures', keys: ['3.1', '3.2'] }
        ] 
      },
      { 
        title: '4. Ateliers/Formations/Conférences', 
        items: [
          { sub: '4.1 Activité 1 (Plaidoyer)', keys: ['4.1.1', '4.1.3', '4.1.4', '4.1.5'] },
          { sub: '4.2 Activité 2 (Gouvernance)', keys: ['4.2.1', '4.2.2', '4.2.3', '4.2.4', '4.2.5'] },
          { sub: '4.3 Activité 3 (Financement)', keys: ['4.3.1', '4.3.2', '4.3.3', '4.3.4', '4.3.5', '4.3.6'] }
        ] 
      },
      { 
        title: '5. Information et Promotion', 
        items: [
        ] 
      },
      { 
        title: '6. Autres dépenses', 
        items: [
          { sub: '6.1 Fonctionnement', keys: ['6.1.1', '6.1.2', '6.1.3', '6.1.4'] }
        ] 
      }
    ];

    let row = 6;
    let subtotalsDirects = []; // Store rows of subtotals to sum them later

    groups.forEach(g => {
      // Group header
      const headerRow = sh.getRow(row);
      headerRow.getCell(2).value = g.title;
      headerRow.getCell(2).font = { bold: true, color: { argb: 'FF0000FF' } };
      let groupStartRow = row + 1;
      row++;

      let hasItems = false;
      g.items.forEach(sub => {
        const subRow = sh.getRow(row);
        subRow.getCell(2).value = sub.sub;
        subRow.getCell(2).font = { italic: true };
        row++;

        sub.keys.forEach(k => {
          hasItems = true;
          const data = budgetData.find(d => d.code === k);
          if(data) {
            sh.getCell(`A${row}`).value = data.code;
            sh.getCell(`B${row}`).value = data.libelle;
            sh.getCell(`C${row}`).value = data.unite;
            sh.getCell(`D${row}`).value = data.nbre;
            sh.getCell(`E${row}`).value = data.cout;
            sh.getCell(`E${row}`).numFmt = moneyFormat;
            sh.getCell(`F${row}`).value = { formula: `D${row}*E${row}`, result: data.total };
            sh.getCell(`F${row}`).numFmt = moneyFormat;

            // MATCH EXACT TEXT for SUMIF: concatenate code and libelle
            const exactText = `${data.code} ${data.libelle}`;
            
            sh.getCell(`G${row}`).value = { formula: `SUMIF('${caisseName}'!H:H, "${exactText}", '${caisseName}'!G:G)`, result: 0 };
            sh.getCell(`G${row}`).numFmt = moneyFormat;
            sh.getCell(`H${row}`).value = { formula: `SUMIF('${banqueName}'!J:J, "${exactText}", '${banqueName}'!H:H)`, result: 0 };
            sh.getCell(`H${row}`).numFmt = moneyFormat;
            sh.getCell(`I${row}`).value = { formula: `G${row}+H${row}`, result: 0 };
            sh.getCell(`I${row}`).numFmt = moneyFormat;
            sh.getCell(`J${row}`).value = { formula: `F${row}-I${row}`, result: 0 };
            sh.getCell(`J${row}`).numFmt = moneyFormat;
            sh.getCell(`K${row}`).value = { formula: `IF(F${row}>0, I${row}/F${row}, 0)`, result: 0 };
            sh.getCell(`K${row}`).numFmt = '0.00%';
            
            // Highlight overbudget
            sh.addConditionalFormatting({
              ref: `J${row}`,
              rules: [{ type: 'cellIs', operator: 'lessThan', formulae: ['0'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFFFC7CE' } }, font: { color: { argb: 'FF9C0006' } } } }]
            });

            row++;
          }
        });
      });

      // Group Subtotal
      if (hasItems) {
        const groupEndRow = row - 1;
        sh.getCell(`B${row}`).value = `Sous-total ${g.title}`;
        sh.getCell(`B${row}`).font = { bold: true };
        ['F', 'G', 'H', 'I', 'J'].forEach(col => {
          sh.getCell(`${col}${row}`).value = { formula: `SUM(${col}${groupStartRow}:${col}${groupEndRow})`, result: 0 };
          sh.getCell(`${col}${row}`).numFmt = moneyFormat;
          sh.getCell(`${col}${row}`).font = { bold: true };
          sh.getCell(`${col}${row}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDEDED' } };
        });
        subtotalsDirects.push(row);
        row++;
      }
      row++; // empty row separator
    });

    // Total Direct Costs
    const totalDirectRow = row;
    sh.getCell(`B${totalDirectRow}`).value = 'TOTAL COÛTS DIRECTS (a)';
    sh.getCell(`B${totalDirectRow}`).font = { bold: true };
    sh.getCell(`B${totalDirectRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDDEBF7' } };
    
    ['F', 'G', 'H', 'I', 'J'].forEach(col => {
      const formulaStr = subtotalsDirects.map(r => `${col}${r}`).join('+');
      sh.getCell(`${col}${totalDirectRow}`).value = { formula: formulaStr || '0', result: 0 };
      sh.getCell(`${col}${totalDirectRow}`).numFmt = moneyFormat;
      sh.getCell(`${col}${totalDirectRow}`).font = { bold: true };
      sh.getCell(`${col}${totalDirectRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDDEBF7' } };
    });
    sh.getCell(`K${totalDirectRow}`).value = { formula: `IF(F${totalDirectRow}>0, I${totalDirectRow}/F${totalDirectRow}, 0)`, result: 0 };
    sh.getCell(`K${totalDirectRow}`).numFmt = '0.00%';
    sh.getCell(`K${totalDirectRow}`).font = { bold: true };
    sh.getCell(`K${totalDirectRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDDEBF7' } };
    row++;

    // Admin Costs
    const adminRow = row;
    sh.getCell(`A${adminRow}`).value = 'ADM';
    sh.getCell(`B${adminRow}`).value = 'Coûts Administratifs (Max 7% des coûts directs) (b)';
    sh.getCell(`B${adminRow}`).font = { bold: true };
    sh.getCell(`F${adminRow}`).value = { formula: `F${totalDirectRow}*0.07`, result: 0 };
    sh.getCell(`F${adminRow}`).numFmt = moneyFormat;
    sh.getCell(`F${adminRow}`).font = { bold: true };
    sh.getCell(`G${adminRow}`).value = { formula: `SUMIF('${caisseName}'!H:H, "ADM*", '${caisseName}'!G:G)`, result: 0 };
    sh.getCell(`G${adminRow}`).numFmt = moneyFormat;
    sh.getCell(`H${adminRow}`).value = { formula: `SUMIF('${banqueName}'!J:J, "ADM*", '${banqueName}'!H:H)`, result: 0 };
    sh.getCell(`H${adminRow}`).numFmt = moneyFormat;
    sh.getCell(`I${adminRow}`).value = { formula: `G${adminRow}+H${adminRow}`, result: 0 };
    sh.getCell(`I${adminRow}`).numFmt = moneyFormat;
    sh.getCell(`I${adminRow}`).font = { bold: true };
    sh.getCell(`J${adminRow}`).value = { formula: `F${adminRow}-I${adminRow}`, result: 0 };
    sh.getCell(`J${adminRow}`).numFmt = moneyFormat;
    sh.getCell(`K${adminRow}`).value = { formula: `IF(F${adminRow}>0, I${adminRow}/F${adminRow}, 0)`, result: 0 };
    sh.getCell(`K${adminRow}`).numFmt = '0.00%';
    row++;

    // Grand Total
    const grandTotalRow = row;
    sh.getCell(`B${grandTotalRow}`).value = 'COÛT TOTAL DU PROJET (a+b)';
    sh.getCell(`B${grandTotalRow}`).font = { bold: true, size: 12 };
    const grandTotalFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF9BC2E6' } };
    sh.getCell(`B${grandTotalRow}`).fill = grandTotalFill;
    
    ['F', 'G', 'H', 'I', 'J'].forEach(col => {
      sh.getCell(`${col}${grandTotalRow}`).value = { formula: `${col}${totalDirectRow}+${col}${adminRow}`, result: 0 };
      sh.getCell(`${col}${grandTotalRow}`).numFmt = moneyFormat;
      sh.getCell(`${col}${grandTotalRow}`).font = { bold: true, size: 12 };
      sh.getCell(`${col}${grandTotalRow}`).fill = grandTotalFill;
    });
    sh.getCell(`K${grandTotalRow}`).value = { formula: `IF(F${grandTotalRow}>0, I${grandTotalRow}/F${grandTotalRow}, 0)`, result: 0 };
    sh.getCell(`K${grandTotalRow}`).numFmt = '0.00%';
    sh.getCell(`K${grandTotalRow}`).font = { bold: true, size: 12 };
    sh.getCell(`K${grandTotalRow}`).fill = grandTotalFill;
  }

  // -------------------------------------------------------------
  // CREATE THE MAIN BLANK TEMPLATES
  // -------------------------------------------------------------
  const shCaisseMain = wb.addWorksheet('Journal de Caisse');
  createJournalCaisse(shCaisseMain);
  
  const shBanqueMain = wb.addWorksheet('Journal de Banque');
  createJournalBanque(shBanqueMain);
  
  const shRapportMain = wb.addWorksheet('Rapport Financier');
  createRapport(shRapportMain, 'Journal de Caisse', 'Journal de Banque');


  // -------------------------------------------------------------
  // HELPER TO GENERATE FAKE DATA FOR PROJECTS
  // -------------------------------------------------------------
  function generateFakeProject(wb, pNum, type) {
    const caisseName = `Ex Projet ${pNum} - Caisse`;
    const banqueName = `Ex Projet ${pNum} - Banque`;
    const rapportName = `Ex Projet ${pNum} - Rapport`;

    const shC = wb.addWorksheet(caisseName);
    createJournalCaisse(shC);
    
    const shB = wb.addWorksheet(banqueName);
    createJournalBanque(shB);

    const shR = wb.addWorksheet(rapportName);
    createRapport(shR, caisseName, banqueName);

    // Insert Fake Data based on Project Type
    shC.getCell('M2').value = (pNum === 1) ? 5000 : (pNum === 2 ? 8000 : 2000); // Opening balance
    shB.getCell('O2').value = 0; // Opening bank balance

    // Generate bank data (subventions and virements)
    let bRow = 6;
    
    // Tranche 1 subvention
    shB.getCell(`C${bRow}`).value = new Date(`2026-01-10`);
    shB.getCell(`D${bRow}`).value = "TR1";
    shB.getCell(`E${bRow}`).value = "Subvention 1ère tranche";
    shB.getCell(`I${bRow}`).value = 350000;
    shB.getCell(`L${bRow}`).value = "AMUSSU";
    shB.getCell(`M${bRow}`).value = "Virement";
    bRow++;

    const addBanque = (dateStr, piece, libelle, benef, montant, ligne) => {
      shB.getCell(`C${bRow}`).value = new Date(dateStr);
      shB.getCell(`D${bRow}`).value = piece;
      shB.getCell(`E${bRow}`).value = libelle;
      shB.getCell(`F${bRow}`).value = benef;
      shB.getCell(`H${bRow}`).value = montant;
      shB.getCell(`J${bRow}`).value = ligne;
      shB.getCell(`L${bRow}`).value = "AMUSSU";
      shB.getCell(`M${bRow}`).value = "Virement";
      shB.getCell(`P${bRow}`).value = "Oui";
      bRow++;
    };

    const addCaisse = (cRow, dateStr, piece, libelle, benef, montant, ligne) => {
      shC.getCell(`C${cRow}`).value = new Date(dateStr);
      shC.getCell(`D${cRow}`).value = piece;
      shC.getCell(`E${cRow}`).value = libelle;
      shC.getCell(`F${cRow}`).value = benef;
      shC.getCell(`G${cRow}`).value = montant;
      shC.getCell(`H${cRow}`).value = ligne;
      shC.getCell(`L${cRow}`).value = "Oui";
      return cRow + 1;
    };

    let cRow = 6;

    if (pNum === 1) { // Plaidoyer focus
      addBanque("2026-01-25", "V01", "Salaire Coordinateur Janvier", "Zineb B.", 9000, "1.1.1 Coordinateur/chargé de projet");
      addBanque("2026-02-25", "V02", "Salaire Coordinateur Février", "Zineb B.", 9000, "1.1.1 Coordinateur/chargé de projet");
      addBanque("2026-02-15", "V03", "Hôtel formation Plaidoyer (2j x 20p)", "Hotel Ibis", 22000, "4.1.1 Restauration et hébergement formation plaidoyer");
      addBanque("2026-03-10", "V04", "Honoraires expert plaidoyer", "Cabinet X", 15000, "4.1.5 Consultant/expert/formateur/modérateur/animateur");
      
      cRow = addCaisse(cRow, "2026-01-20", "PC01", "Achat fournitures", "Librairie", 850, "6.1.2 Consommables - fournitures de bureau");
      cRow = addCaisse(cRow, "2026-02-14", "PC02", "Perdiem animateur", "Ali S.", 600, "2.2.1 Perdiem forfaitaires (Restauration et hébergement)");
      cRow = addCaisse(cRow, "2026-02-16", "PC03", "Transport participants plaidoyer", "Divers", 1200, "2.2.2 Remboursements des frais des missions");
      
      shB.getCell(`I${bRow}`).value = 150000; // Tranche 2
      shB.getCell(`C${bRow}`).value = new Date("2026-06-01");
      shB.getCell(`E${bRow}`).value = "Subvention 2ème tranche";
      bRow++;
    } 
    else if (pNum === 2) { // Gouvernance & Formation focus
      addBanque("2026-02-05", "V01", "Hôtel Atelier stratégique", "Hotel Rabat", 31000, "4.2.2 Hébergement atelier stratégique");
      addBanque("2026-02-10", "V02", "Honoraires formateur gouvernance", "Expert Y", 20000, "4.2.5 Consultant expert formateur (Act.2)");
      addBanque("2026-04-10", "V03", "Restauration formation fundraising", "Traiteur M", 15000, "4.3.1 Restauration formation montage projets/fundraising");
      addBanque("2026-05-25", "V04", "Salaire Admin Mai", "Afaf B.", 7000, "1.1.2 Responsable admin/finance");
      
      cRow = addCaisse(cRow, "2026-02-06", "PC01", "Remboursement transport participantes", "Divers", 2400, "4.2.3 Remboursement déplacement participantes - atelier stratégique");
      cRow = addCaisse(cRow, "2026-03-01", "PC02", "Frais internet (quote part)", "Maroc Telecom", 250, "6.1.3 Autres services (tél/fax, électricité, maintenance)");
      cRow = addCaisse(cRow, "2026-04-11", "PC03", "Transport participants fundraising", "Divers", 3100, "4.3.3 Remboursement déplacement formation montage projets");
    }
    else if (pNum === 3) { // Equipement & Digital focus
      addBanque("2026-01-15", "V01", "Achat PC et imprimantes", "Electroplanet", 4800, "3.2 Equipement bureautique (ecran, clavier, souris, disque externe)");
      addBanque("2026-02-20", "V02", "Agence web - Espace collaboratif", "Sora Digital", 35000, "4.2.4 Développement espace numérique collaboratif");
      addBanque("2026-05-10", "V03", "Organisation Webinaire", "Zoom & Agence", 18000, "4.3.5 Organisation webinaire national");
      addBanque("2026-06-05", "V04", "Elaboration guide bailleurs (impression)", "Imprimerie Z", 12000, "4.3.4 Élaboration du guide des bailleurs");
      
      cRow = addCaisse(cRow, "2026-01-18", "PC01", "Achat Antivirus Kaspersky", "Store", 900, "3.1 Equipement informatique (Antivirus, mailing)");
      cRow = addCaisse(cRow, "2026-03-15", "PC02", "Cartouches encre", "Librairie", 1100, "6.1.2 Consommables - fournitures de bureau");
      cRow = addCaisse(cRow, "2026-05-12", "PC03", "Frais bancaires caisse", "Banque", 55, "6.1.4 Services financiers (frais bancaires, etc)");
    }
  }

  generateFakeProject(wb, 1, 'Plaidoyer');
  generateFakeProject(wb, 2, 'Gouvernance');
  generateFakeProject(wb, 3, 'Digital');

  // -------------------------------------------------------------
  // SAVE WORKBOOK
  // -------------------------------------------------------------
  const outPath = path.join(__dirname, '..', 'Modele_Financier_AMUSSU_V2.xlsx');
  await wb.xlsx.writeFile(outPath);
  console.log('File generated successfully at', outPath);
}

generateExcel().catch(console.error);
