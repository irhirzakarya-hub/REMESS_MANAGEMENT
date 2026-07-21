const ExcelJS = require('exceljs');
const JsonManager = require('./JsonManager');

class ExcelExportService {
  static async exportProject(projetId) {
    const projects = JsonManager.getProjects();
    const projet = projects.find(p => p.id === projetId);
    if (!projet) throw new Error('Projet non trouvé');

    const budgetLines = JsonManager.getBudgetLines().filter(bl => bl.projet_id === projetId);
    const jb = JsonManager.getJournalBanque(projetId);
    const jc = JsonManager.getJournalCaisse(projetId);

    const wb = new ExcelJS.Workbook();
    wb.creator = 'REMESS System';
    wb.created = new Date();

    const headerFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
    const headerFont = { color: { argb: 'FFFFFFFF' }, bold: true };
    const moneyFormat = '#,##0.00 "MAD"';

    // 1. DATA SHEET
    const shData = wb.addWorksheet('Data_Listes', { state: 'hidden' });
    shData.getCell('A1').value = 'Lignes Budgétaires';
    const bLines = budgetLines.map(bl => `${bl.code} ${bl.intitule}`);
    bLines.forEach((l, i) => { shData.getCell(`A${i+2}`).value = l; });
    const validationRange = `Data_Listes!$A$2:$A$${bLines.length + 1}`;
    
    shData.getCell('C1').value = 'Modes de paiement';
    ['Virement', 'Chèque', 'Prélèvement', 'Mise à disposition', 'Espèces'].forEach((l, i) => { shData.getCell(`C${i+2}`).value = l; });
    shData.getCell('E1').value = 'Oui/Non';
    shData.getCell('E2').value = 'Oui';
    shData.getCell('E3').value = 'Non';

    // 2. JOURNAL CAISSE
    const shCaisse = wb.addWorksheet('Journal de Caisse');
    shCaisse.views = [{ state: 'frozen', ySplit: 5 }];
    shCaisse.properties.tabColor = { argb: 'FFF2A500' };
    shCaisse.getCell('A1').value = 'JOURNAL DE CAISSE - ' + projet.nom;
    shCaisse.getCell('A1').font = { bold: true, size: 14 };
    shCaisse.getCell('L2').value = 'Solde d\'ouverture de caisse :';
    shCaisse.getCell('L2').font = { bold: true };
    shCaisse.getCell('M2').value = jc ? parseFloat(jc.plafond_caisse) || 0 : 0;
    shCaisse.getCell('M2').numFmt = moneyFormat;
    shCaisse.getCell('M2').font = { bold: true };

    const cHeaders = ['Année', 'Mois', 'Date', 'N° Pièce', 'Libellé (Tiers / Description)', 'Bénéficiaire', 'Montant MAD', 'Ligne budgétaire', 'Activité', 'Financeur', 'Mode de paiement', 'Justificatif', 'Solde Caisse (cumulé)', 'Observations'];
    const cCols = [8, 8, 12, 12, 40, 20, 15, 45, 15, 15, 15, 12, 20, 30];
    cHeaders.forEach((h, i) => {
      const cell = shCaisse.getCell(5, i + 1);
      cell.value = h; cell.fill = headerFill; cell.font = headerFont; cell.alignment = { horizontal: 'center' };
      shCaisse.getColumn(i + 1).width = cCols[i];
    });

    let cRow = 6;
    if (jc && jc.operations) {
      const ops = jc.operations.filter(o => o.statut !== 'rejete').sort((a, b) => new Date(a.date) - new Date(b.date));
      ops.forEach(op => {
        shCaisse.getCell(`A${cRow}`).value = { formula: `IF(C${cRow}<>"", YEAR(C${cRow}), "")`, result: new Date(op.date).getFullYear() };
        shCaisse.getCell(`B${cRow}`).value = { formula: `IF(C${cRow}<>"", MONTH(C${cRow}), "")`, result: new Date(op.date).getMonth() + 1 };
        shCaisse.getCell(`C${cRow}`).value = new Date(op.date);
        shCaisse.getCell(`C${cRow}`).numFmt = 'dd/mm/yyyy';
        shCaisse.getCell(`D${cRow}`).value = op.numero_piece || op.numero_operation;
        shCaisse.getCell(`E${cRow}`).value = op.libelle;
        shCaisse.getCell(`F${cRow}`).value = op.beneficiaire;
        shCaisse.getCell(`G${cRow}`).value = op.debit || 0;
        shCaisse.getCell(`G${cRow}`).numFmt = moneyFormat;
        const bl = budgetLines.find(b => b.id === op.ligne_budgetaire_id);
        shCaisse.getCell(`H${cRow}`).value = bl ? `${bl.code} ${bl.intitule}` : '';
        shCaisse.getCell(`H${cRow}`).dataValidation = { type: 'list', allowBlank: true, formulae: [`${validationRange}`] };
        shCaisse.getCell(`I${cRow}`).value = op.categorie || '';
        shCaisse.getCell(`J${cRow}`).value = op.entite_payeuse || 'AMUSSU';
        shCaisse.getCell(`K${cRow}`).value = op.mode_paiement || 'Espèces';
        shCaisse.getCell(`L${cRow}`).value = (op.pieces_justificatives && op.pieces_justificatives.length > 0) ? 'Oui' : 'Non';
        
        shCaisse.getCell(`M${cRow}`).numFmt = moneyFormat;
        shCaisse.getCell(`M${cRow}`).value = { formula: cRow === 6 ? `IF(C${cRow}<>"", M2-G${cRow}, "")` : `IF(C${cRow}<>"", M${cRow-1}-G${cRow}, "")`, result: op.solde_apres };
        shCaisse.addConditionalFormatting({ ref: `M${cRow}`, rules: [{ type: 'cellIs', operator: 'lessThan', formulae: ['0'], style: { font: { color: { argb: 'FFFF0000' } } } }] });
        shCaisse.getCell(`N${cRow}`).value = op.observations || '';
        cRow++;
      });
    }
    const maxC = cRow + 50;
    for(let r = cRow; r <= maxC; r++) {
      shCaisse.getCell(`A${r}`).value = { formula: `IF(C${r}<>"", YEAR(C${r}), "")`, result: '' };
      shCaisse.getCell(`B${r}`).value = { formula: `IF(C${r}<>"", MONTH(C${r}), "")`, result: '' };
      shCaisse.getCell(`C${r}`).numFmt = 'dd/mm/yyyy';
      shCaisse.getCell(`G${r}`).numFmt = moneyFormat;
      shCaisse.getCell(`H${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: [`${validationRange}`] };
      shCaisse.getCell(`K${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Espèces"'] };
      shCaisse.getCell(`L${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ['Data_Listes!$E$2:$E$3'] };
      shCaisse.getCell(`M${r}`).numFmt = moneyFormat;
      shCaisse.getCell(`M${r}`).value = { formula: r === 6 ? `IF(C${r}<>"", M2-G${r}, "")` : `IF(C${r}<>"", M${r-1}-G${r}, "")`, result: '' };
      shCaisse.addConditionalFormatting({ ref: `M${r}`, rules: [{ type: 'cellIs', operator: 'lessThan', formulae: ['0'], style: { font: { color: { argb: 'FFFF0000' } } } }] });
    }
    const cTotalRow = maxC + 2;
    shCaisse.getCell(`F${cTotalRow}`).value = 'Total des sorties :'; shCaisse.getCell(`F${cTotalRow}`).font = { bold: true };
    shCaisse.getCell(`G${cTotalRow}`).value = { formula: `SUM(G6:G${maxC})`, result: 0 }; shCaisse.getCell(`G${cTotalRow}`).numFmt = moneyFormat; shCaisse.getCell(`G${cTotalRow}`).font = { bold: true };
    shCaisse.getCell(`L${cTotalRow}`).value = 'Solde de clôture :'; shCaisse.getCell(`L${cTotalRow}`).font = { bold: true };
    shCaisse.getCell(`M${cTotalRow}`).value = { formula: `M2-G${cTotalRow}`, result: 0 }; shCaisse.getCell(`M${cTotalRow}`).numFmt = moneyFormat; shCaisse.getCell(`M${cTotalRow}`).font = { bold: true };


    // 3. JOURNAL BANQUE
    const shBanque = wb.addWorksheet('Journal de Banque');
    shBanque.views = [{ state: 'frozen', ySplit: 5 }];
    shBanque.properties.tabColor = { argb: 'FF0070C0' };
    shBanque.getCell('A1').value = 'JOURNAL DE BANQUE - ' + projet.nom;
    shBanque.getCell('A1').font = { bold: true, size: 14 };
    shBanque.getCell('N2').value = 'Solde d\'ouverture bancaire :';
    shBanque.getCell('N2').font = { bold: true };
    shBanque.getCell('O2').value = 0;
    shBanque.getCell('O2').numFmt = moneyFormat;
    shBanque.getCell('O2').font = { bold: true };

    const bHeaders = ['Année', 'Mois', 'Date', 'N° Pièce', 'Libellé (Tiers / Description)', 'Bénéficiaire', 'Réf virement/chèque', 'Débit (Sortie)', 'Crédit (Entrée)', 'Ligne budgétaire', 'Activité', 'Financeur', 'Mode de paiement', 'Tranche', 'Solde bancaire', 'Rapproché', 'Observations'];
    const bCols = [8, 8, 12, 12, 40, 20, 18, 15, 15, 45, 15, 15, 15, 10, 20, 12, 30];
    bHeaders.forEach((h, i) => {
      const cell = shBanque.getCell(5, i + 1);
      cell.value = h; cell.fill = headerFill; cell.font = headerFont; cell.alignment = { horizontal: 'center' };
      shBanque.getColumn(i + 1).width = bCols[i];
    });

    let bRow = 6;
    if (jb && jb.operations) {
      const ops = jb.operations.filter(o => o.statut !== 'rejete').sort((a, b) => new Date(a.date) - new Date(b.date));
      ops.forEach(op => {
        shBanque.getCell(`A${bRow}`).value = { formula: `IF(C${bRow}<>"", YEAR(C${bRow}), "")`, result: new Date(op.date).getFullYear() };
        shBanque.getCell(`B${bRow}`).value = { formula: `IF(C${bRow}<>"", MONTH(C${bRow}), "")`, result: new Date(op.date).getMonth() + 1 };
        shBanque.getCell(`C${bRow}`).value = new Date(op.date);
        shBanque.getCell(`C${bRow}`).numFmt = 'dd/mm/yyyy';
        shBanque.getCell(`D${bRow}`).value = op.numero_piece || op.numero_operation;
        shBanque.getCell(`E${bRow}`).value = op.libelle;
        shBanque.getCell(`F${bRow}`).value = op.beneficiaire;
        shBanque.getCell(`G${bRow}`).value = op.reference_bancaire;
        shBanque.getCell(`H${bRow}`).value = op.debit || 0;
        shBanque.getCell(`H${bRow}`).numFmt = moneyFormat;
        shBanque.getCell(`I${bRow}`).value = op.credit || 0;
        shBanque.getCell(`I${bRow}`).numFmt = moneyFormat;
        const bl = budgetLines.find(b => b.id === op.ligne_budgetaire_id);
        shBanque.getCell(`J${bRow}`).value = bl ? `${bl.code} ${bl.intitule}` : '';
        shBanque.getCell(`J${bRow}`).dataValidation = { type: 'list', allowBlank: true, formulae: [`${validationRange}`] };
        shBanque.getCell(`K${bRow}`).value = op.categorie || '';
        shBanque.getCell(`L${bRow}`).value = op.entite_payeuse || 'AMUSSU';
        shBanque.getCell(`M${bRow}`).value = op.mode_paiement;
        shBanque.getCell(`N${bRow}`).value = ''; // tranche
        shBanque.getCell(`P${bRow}`).value = op.statut === 'valide' ? 'Oui' : 'Non';
        shBanque.getCell(`O${bRow}`).numFmt = moneyFormat;
        shBanque.getCell(`O${bRow}`).value = { formula: bRow === 6 ? `IF(C${bRow}<>"", O2+I${bRow}-H${bRow}, "")` : `IF(C${bRow}<>"", O${bRow-1}+I${bRow}-H${bRow}, "")`, result: op.solde_apres };
        shBanque.addConditionalFormatting({ ref: `O${bRow}`, rules: [{ type: 'cellIs', operator: 'lessThan', formulae: ['0'], style: { font: { color: { argb: 'FFFF0000' } } } }] });
        shBanque.getCell(`Q${bRow}`).value = op.observations || '';
        bRow++;
      });
    }
    const maxB = bRow + 50;
    for(let r = bRow; r <= maxB; r++) {
      shBanque.getCell(`A${r}`).value = { formula: `IF(C${r}<>"", YEAR(C${r}), "")`, result: '' };
      shBanque.getCell(`B${r}`).value = { formula: `IF(C${r}<>"", MONTH(C${r}), "")`, result: '' };
      shBanque.getCell(`C${r}`).numFmt = 'dd/mm/yyyy';
      shBanque.getCell(`H${r}`).numFmt = moneyFormat;
      shBanque.getCell(`I${r}`).numFmt = moneyFormat;
      shBanque.getCell(`J${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: [`${validationRange}`] };
      shBanque.getCell(`M${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ['Data_Listes!$C$2:$C$6'] };
      shBanque.getCell(`P${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ['Data_Listes!$E$2:$E$3'] };
      shBanque.getCell(`O${r}`).numFmt = moneyFormat;
      shBanque.getCell(`O${r}`).value = { formula: r === 6 ? `IF(C${r}<>"", O2+I${r}-H${r}, "")` : `IF(C${r}<>"", O${r-1}+I${r}-H${r}, "")`, result: '' };
      shBanque.addConditionalFormatting({ ref: `O${r}`, rules: [{ type: 'cellIs', operator: 'lessThan', formulae: ['0'], style: { font: { color: { argb: 'FFFF0000' } } } }] });
    }
    const bTotalRow = maxB + 2;
    shBanque.getCell(`G${bTotalRow}`).value = 'Totaux :'; shBanque.getCell(`G${bTotalRow}`).font = { bold: true };
    shBanque.getCell(`H${bTotalRow}`).value = { formula: `SUM(H6:H${maxB})`, result: 0 }; shBanque.getCell(`H${bTotalRow}`).numFmt = moneyFormat; shBanque.getCell(`H${bTotalRow}`).font = { bold: true };
    shBanque.getCell(`I${bTotalRow}`).value = { formula: `SUM(I6:I${maxB})`, result: 0 }; shBanque.getCell(`I${bTotalRow}`).numFmt = moneyFormat; shBanque.getCell(`I${bTotalRow}`).font = { bold: true };
    shBanque.getCell(`N${bTotalRow}`).value = 'Solde de clôture :'; shBanque.getCell(`N${bTotalRow}`).font = { bold: true };
    shBanque.getCell(`O${bTotalRow}`).value = { formula: `O2+I${bTotalRow}-H${bTotalRow}`, result: 0 }; shBanque.getCell(`O${bTotalRow}`).numFmt = moneyFormat; shBanque.getCell(`O${bTotalRow}`).font = { bold: true };


    // 4. RAPPORT FINANCIER
    const shRapport = wb.addWorksheet('Rapport Financier');
    shRapport.views = [{ state: 'frozen', ySplit: 5 }];
    shRapport.properties.tabColor = { argb: 'FF8064A2' };
    shRapport.getCell('A1').value = 'RAPPORT FINANCIER D\'EXÉCUTION DU BUDGET';
    shRapport.getCell('A1').font = { bold: true, size: 14 };

    const rHeaders = ['Code', 'Libellé de la dépense', 'Unité', 'Nbr Unités', 'Coût unitaire (MAD)', 'Coût total budgétisé', 'Dépenses Caisse (MAD)', 'Dépenses Banque (MAD)', 'Total Dépenses', 'Écart', '% Consommé', 'Explication de l\'écart'];
    const rCols = [10, 45, 12, 12, 18, 20, 20, 20, 20, 18, 12, 35];
    rHeaders.forEach((h, i) => {
      const cell = shRapport.getCell(5, i + 1);
      cell.value = h; cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF5B9BD5' } }; cell.font = headerFont; cell.alignment = { horizontal: 'center', wrapText: true };
      shRapport.getColumn(i + 1).width = rCols[i];
    });

    const groups = [
      { title: '1. Ressources humaines', items: [{ sub: '1.1 Personnel salarié', keys: ['1.1.1', '1.1.2'] }, { sub: '1.2 Bénévoles', keys: ['1.2.1', '1.2.2'] }] },
      { title: '2. Voyages du personnel', items: [{ sub: '2.2 Allocations journalières', keys: ['2.2.1', '2.2.2'] }] },
      { title: '3. Équipements', items: [{ sub: '3. Équipement et fournitures', keys: ['3.1', '3.2'] }] },
      { title: '4. Ateliers/Formations/Conférences', items: [{ sub: '4.1 Activité 1 (Plaidoyer)', keys: ['4.1.1', '4.1.2', '4.1.3', '4.1.4', '4.1.5'] }, { sub: '4.2 Activité 2 (Gouvernance)', keys: ['4.2.1', '4.2.2', '4.2.3', '4.2.4', '4.2.5'] }, { sub: '4.3 Activité 3 (Financement)', keys: ['4.3.1', '4.3.2', '4.3.3', '4.3.4', '4.3.5', '4.3.6'] }] },
      { title: '5. Information et Promotion', items: [] },
      { title: '6. Autres dépenses', items: [{ sub: '6.1 Fonctionnement', keys: ['6.1.1', '6.1.2', '6.1.3', '6.1.4'] }] }
    ];

    let row = 6;
    let subtotalsDirects = [];
    const cName = 'Journal de Caisse';
    const bName = 'Journal de Banque';

    groups.forEach(g => {
      const headerRow = shRapport.getRow(row);
      headerRow.getCell(2).value = g.title;
      headerRow.getCell(2).font = { bold: true, color: { argb: 'FF0000FF' } };
      let groupStartRow = row + 1;
      row++;
      let hasItems = false;

      g.items.forEach(sub => {
        const subRow = shRapport.getRow(row);
        subRow.getCell(2).value = sub.sub;
        subRow.getCell(2).font = { italic: true };
        row++;

        sub.keys.forEach(k => {
          const bl = budgetLines.find(b => b.code === k);
          if (bl) {
            hasItems = true;
            shRapport.getCell(`A${row}`).value = bl.code;
            shRapport.getCell(`B${row}`).value = bl.intitule;
            shRapport.getCell(`C${row}`).value = bl.unite || '';
            shRapport.getCell(`D${row}`).value = bl.nbre_unites_prevu || 1;
            shRapport.getCell(`E${row}`).value = bl.valeur_unitaire_prevu || bl.budget_prevu;
            shRapport.getCell(`E${row}`).numFmt = moneyFormat;
            shRapport.getCell(`F${row}`).value = { formula: `D${row}*E${row}`, result: bl.budget_prevu };
            shRapport.getCell(`F${row}`).numFmt = moneyFormat;
            
            const exactText = `${bl.code} ${bl.intitule}`;
            shRapport.getCell(`G${row}`).value = { formula: `SUMIF('${cName}'!H:H, "${exactText}", '${cName}'!G:G)`, result: 0 };
            shRapport.getCell(`G${row}`).numFmt = moneyFormat;
            shRapport.getCell(`H${row}`).value = { formula: `SUMIF('${bName}'!J:J, "${exactText}", '${bName}'!H:H)`, result: 0 };
            shRapport.getCell(`H${row}`).numFmt = moneyFormat;
            shRapport.getCell(`I${row}`).value = { formula: `G${row}+H${row}`, result: 0 };
            shRapport.getCell(`I${row}`).numFmt = moneyFormat;
            shRapport.getCell(`J${row}`).value = { formula: `F${row}-I${row}`, result: 0 };
            shRapport.getCell(`J${row}`).numFmt = moneyFormat;
            shRapport.getCell(`K${row}`).value = { formula: `IF(F${row}>0, I${row}/F${row}, 0)`, result: 0 };
            shRapport.getCell(`K${row}`).numFmt = '0.00%';
            shRapport.addConditionalFormatting({ ref: `J${row}`, rules: [{ type: 'cellIs', operator: 'lessThan', formulae: ['0'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFFFC7CE' } }, font: { color: { argb: 'FF9C0006' } } } }] });
            row++;
          }
        });
      });

      if (hasItems) {
        const groupEndRow = row - 1;
        shRapport.getCell(`B${row}`).value = `Sous-total ${g.title}`;
        shRapport.getCell(`B${row}`).font = { bold: true };
        ['F', 'G', 'H', 'I', 'J'].forEach(col => {
          shRapport.getCell(`${col}${row}`).value = { formula: `SUM(${col}${groupStartRow}:${col}${groupEndRow})`, result: 0 };
          shRapport.getCell(`${col}${row}`).numFmt = moneyFormat;
          shRapport.getCell(`${col}${row}`).font = { bold: true };
          shRapport.getCell(`${col}${row}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDEDED' } };
        });
        subtotalsDirects.push(row);
        row++;
      }
      row++;
    });

    const totalDirectRow = row;
    shRapport.getCell(`B${totalDirectRow}`).value = 'TOTAL COÛTS DIRECTS (a)';
    shRapport.getCell(`B${totalDirectRow}`).font = { bold: true };
    shRapport.getCell(`B${totalDirectRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDDEBF7' } };
    ['F', 'G', 'H', 'I', 'J'].forEach(col => {
      const formulaStr = subtotalsDirects.map(r => `${col}${r}`).join('+');
      shRapport.getCell(`${col}${totalDirectRow}`).value = { formula: formulaStr || '0', result: 0 };
      shRapport.getCell(`${col}${totalDirectRow}`).numFmt = moneyFormat;
      shRapport.getCell(`${col}${totalDirectRow}`).font = { bold: true };
      shRapport.getCell(`${col}${totalDirectRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDDEBF7' } };
    });
    shRapport.getCell(`K${totalDirectRow}`).value = { formula: `IF(F${totalDirectRow}>0, I${totalDirectRow}/F${totalDirectRow}, 0)`, result: 0 };
    shRapport.getCell(`K${totalDirectRow}`).numFmt = '0.00%';
    shRapport.getCell(`K${totalDirectRow}`).font = { bold: true };
    shRapport.getCell(`K${totalDirectRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDDEBF7' } };
    row++;

    const adminRow = row;
    shRapport.getCell(`A${adminRow}`).value = 'ADM';
    shRapport.getCell(`B${adminRow}`).value = 'Coûts Administratifs (Max 7% des coûts directs) (b)';
    shRapport.getCell(`B${adminRow}`).font = { bold: true };
    shRapport.getCell(`F${adminRow}`).value = { formula: `F${totalDirectRow}*0.07`, result: 0 };
    shRapport.getCell(`F${adminRow}`).numFmt = moneyFormat;
    shRapport.getCell(`F${adminRow}`).font = { bold: true };
    shRapport.getCell(`G${adminRow}`).value = { formula: `SUMIF('${cName}'!H:H, "ADM*", '${cName}'!G:G)`, result: 0 };
    shRapport.getCell(`G${adminRow}`).numFmt = moneyFormat;
    shRapport.getCell(`H${adminRow}`).value = { formula: `SUMIF('${bName}'!J:J, "ADM*", '${bName}'!H:H)`, result: 0 };
    shRapport.getCell(`H${adminRow}`).numFmt = moneyFormat;
    shRapport.getCell(`I${adminRow}`).value = { formula: `G${adminRow}+H${adminRow}`, result: 0 };
    shRapport.getCell(`I${adminRow}`).numFmt = moneyFormat;
    shRapport.getCell(`I${adminRow}`).font = { bold: true };
    shRapport.getCell(`J${adminRow}`).value = { formula: `F${adminRow}-I${adminRow}`, result: 0 };
    shRapport.getCell(`J${adminRow}`).numFmt = moneyFormat;
    shRapport.getCell(`K${adminRow}`).value = { formula: `IF(F${adminRow}>0, I${adminRow}/F${adminRow}, 0)`, result: 0 };
    shRapport.getCell(`K${adminRow}`).numFmt = '0.00%';
    row++;

    const grandTotalRow = row;
    shRapport.getCell(`B${grandTotalRow}`).value = 'COÛT TOTAL DU PROJET (a+b)';
    shRapport.getCell(`B${grandTotalRow}`).font = { bold: true, size: 12 };
    const grandTotalFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF9BC2E6' } };
    shRapport.getCell(`B${grandTotalRow}`).fill = grandTotalFill;
    ['F', 'G', 'H', 'I', 'J'].forEach(col => {
      shRapport.getCell(`${col}${grandTotalRow}`).value = { formula: `${col}${totalDirectRow}+${col}${adminRow}`, result: 0 };
      shRapport.getCell(`${col}${grandTotalRow}`).numFmt = moneyFormat;
      shRapport.getCell(`${col}${grandTotalRow}`).font = { bold: true, size: 12 };
      shRapport.getCell(`${col}${grandTotalRow}`).fill = grandTotalFill;
    });
    shRapport.getCell(`K${grandTotalRow}`).value = { formula: `IF(F${grandTotalRow}>0, I${grandTotalRow}/F${grandTotalRow}, 0)`, result: 0 };
    shRapport.getCell(`K${grandTotalRow}`).numFmt = '0.00%';
    shRapport.getCell(`K${grandTotalRow}`).font = { bold: true, size: 12 };
    shRapport.getCell(`K${grandTotalRow}`).fill = grandTotalFill;

    return wb;
  }
}

module.exports = ExcelExportService;
