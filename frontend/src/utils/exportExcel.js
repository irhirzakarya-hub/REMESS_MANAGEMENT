import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

// --- Shared Styles ---
const titleStyle = {
  font: { name: 'Arial', size: 16, bold: true, color: { argb: 'FFFFFFFF' } },
  alignment: { horizontal: 'center', vertical: 'middle' },
  fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } }, // Dark blue-gray
  border: {
    top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' }
  }
};

const headerStyle = {
  font: { name: 'Arial', size: 12, bold: true, color: { argb: 'FFFFFFFF' } },
  alignment: { horizontal: 'center', vertical: 'middle' },
  fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } },
  border: {
    top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' }
  }
};

const kpiLabelStyle = {
  font: { name: 'Arial', size: 11, bold: true },
  alignment: { horizontal: 'left', vertical: 'middle' },
  fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } },
  border: {
    top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' }
  }
};

const kpiValueStyle = {
  font: { name: 'Arial', size: 11, bold: true },
  alignment: { horizontal: 'right', vertical: 'middle' },
  border: {
    top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' }
  }
};

// --- Report Export ---
export const generateExcelReport = async (reportData, projectName, periodName, t) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(t('reports.title') || 'Rapport');

  // Define Columns (Shifted to start from C)
  worksheet.columns = [
    { width: 5 },  // A (Margin)
    { width: 5 },  // B (Margin)
    { width: 20 }, // C (Date)
    { width: 35 }, // D (Ref)
    { width: 60 }, // E (Description)
    { width: 30 }, // F (Amount)
  ];

  // 1. Title Row
  worksheet.mergeCells('C1:F1');
  const titleCell = worksheet.getCell('C1');
  titleCell.value = `${t('reports.title') || 'Rapport'} : ${projectName || ''}`;
  titleCell.style = titleStyle;
  worksheet.getRow(1).height = 30;

  // 2. Period Row
  worksheet.mergeCells('C2:F2');
  const periodCell = worksheet.getCell('C2');
  periodCell.value = periodName ? `${t('finance.period_name')}: ${periodName}` : t('reports.global_all');
  periodCell.style = {
    font: { name: 'Arial', size: 11, italic: true, color: { argb: 'FF475569' } },
    alignment: { horizontal: 'center', vertical: 'middle' }
  };
  worksheet.getRow(2).height = 20;

  // Empty row
  worksheet.addRow([]);

  // 1. Category Details
  const catTitleRow = worksheet.addRow(['', '', t('reports.breakdown')]);
  worksheet.mergeCells(`C${catTitleRow.number}:F${catTitleRow.number}`);
  catTitleRow.getCell(3).style = { ...titleStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } } };
  
  worksheet.addRow([]);

  reportData.data.categories.forEach(cat => {
    // Category Header
    const cRow1 = worksheet.addRow(['', '', cat.categoryName, '', t('reports.available'), cat.solde_restant]);
    worksheet.mergeCells(`C${cRow1.number}:D${cRow1.number}`);
    cRow1.getCell(3).style = { font: { name: 'Arial', size: 12, bold: true }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } }, alignment: { vertical: 'middle' }, border: { bottom: { style: 'thin' } } };
    cRow1.getCell(5).style = { font: { name: 'Arial', size: 10, bold: true }, alignment: { horizontal: 'right', vertical: 'middle' }, border: { bottom: { style: 'thin' } } };
    cRow1.getCell(6).style = { font: { name: 'Arial', size: 11, bold: true }, numFmt: '#,##0.00', alignment: { horizontal: 'right', vertical: 'middle' }, border: { bottom: { style: 'thin' } } };
    
    const cRow2 = worksheet.addRow(['', '', '', '', t('reports.execution'), `${cat.taux_execution}%`]);
    worksheet.mergeCells(`C${cRow2.number}:D${cRow2.number}`);
    cRow2.getCell(5).style = { font: { name: 'Arial', size: 10, bold: true }, alignment: { horizontal: 'right', vertical: 'middle' } };
    cRow2.getCell(6).style = { font: { name: 'Arial', size: 11, bold: true }, alignment: { horizontal: 'right', vertical: 'middle' } };

    // Operations Header
    const opsHeaderRow = worksheet.addRow(['', '', t('common.date'), t('finance.ref'), t('finance.description'), t('finance.amount')]);
    opsHeaderRow.getCell(3).style = headerStyle;
    opsHeaderRow.getCell(4).style = headerStyle;
    opsHeaderRow.getCell(5).style = headerStyle;
    opsHeaderRow.getCell(6).style = headerStyle;

    if (cat.operations.length === 0) {
      const emptyRow = worksheet.addRow(['', '', t('finance.no_operations')]);
      worksheet.mergeCells(`C${emptyRow.number}:F${emptyRow.number}`);
      emptyRow.getCell(3).style = { alignment: { horizontal: 'center' }, font: { italic: true, color: { argb: 'FF64748B' } } };
    } else {
      cat.operations.forEach(op => {
        const amount = op.debit > 0 ? -op.debit : op.credit;
        const color = op.debit > 0 ? 'FFDC2626' : 'FF16A34A';
        const row = worksheet.addRow([
          '',
          '',
          new Date(op.date).toLocaleDateString(),
          op.numero_operation,
          op.libelle,
          amount
        ]);
        
        row.getCell(3).alignment = { horizontal: 'center' };
        row.getCell(4).alignment = { horizontal: 'center' };
        row.getCell(5).alignment = { horizontal: 'left' };
        row.getCell(6).alignment = { horizontal: 'right' };
        row.getCell(6).numFmt = '#,##0.00';
        row.getCell(6).font = { color: { argb: color }, bold: true };
        
        // Add light border
        for(let col = 3; col <= 6; col++) {
          row.getCell(col).border = { top: { style: 'thin', color: { argb: 'FFE2E8F0' } }, bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } } };
        }
      });
    }

    worksheet.addRow([]);
    worksheet.addRow([]);
  });

  // 2. KPI Summary at the bottom
  const summaryTitleText = t('finance.summary') === 'finance.summary' ? 'Résumé Global' : t('finance.summary') || 'Résumé Global';
  const summaryTitleRow = worksheet.addRow(['', '', summaryTitleText]);
  worksheet.mergeCells(`C${summaryTitleRow.number}:F${summaryTitleRow.number}`);
  summaryTitleRow.getCell(3).style = { ...titleStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } } };
  
  worksheet.addRow([]);

  const { resume } = reportData.data;
  const kpiRow1 = worksheet.addRow(['', '', t('reports.total_budget'), resume.budget_total, t('reports.execution_rate'), `${resume.taux_execution_global}%`]);
  kpiRow1.getCell(3).style = kpiLabelStyle;
  kpiRow1.getCell(4).style = { ...kpiValueStyle, numFmt: '#,##0.00' };
  kpiRow1.getCell(5).style = kpiLabelStyle;
  kpiRow1.getCell(6).style = kpiValueStyle;

  const kpiRow2 = worksheet.addRow(['', '', t('reports.total_incomes'), resume.total_credit, t('reports.total_expenses'), resume.total_debit]);
  kpiRow2.getCell(3).style = kpiLabelStyle;
  kpiRow2.getCell(4).style = { ...kpiValueStyle, numFmt: '#,##0.00', font: { ...kpiValueStyle.font, color: { argb: 'FF16A34A' } } }; // Green
  kpiRow2.getCell(5).style = kpiLabelStyle;
  kpiRow2.getCell(6).style = { ...kpiValueStyle, numFmt: '#,##0.00', font: { ...kpiValueStyle.font, color: { argb: 'FFDC2626' } } }; // Red

  worksheet.addRow([]);

  // Generate File
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const safeProjectName = projectName ? projectName.replace(/[^a-z0-9]/gi, '_').toLowerCase() : 'global';
  const fileName = `Rapport_${safeProjectName}_${new Date().toISOString().split('T')[0]}.xlsx`;
  
  saveAs(blob, fileName);
};

// --- Journal Operations Export ---
export const generateJournalExcel = async (operations, projectName, filters, t) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(t('operations.title') || 'Journal');

  // Define Columns (Shifted to C)
  worksheet.columns = [
    { width: 5 },  // A
    { width: 5 },  // B
    { width: 35 }, // C (Budget Line)
    { width: 15 }, // D (No)
    { width: 20 }, // E (Date)
    { width: 50 }, // F (Description)
    { width: 25 }, // G (Amount)
  ];

  // 1. Title
  worksheet.mergeCells('C1:G1');
  const titleCell = worksheet.getCell('C1');
  const typeText = filters.journal === 'all' ? 'Général' : filters.journal;
  titleCell.value = `Journal ${typeText} - ${projectName || 'Global'}`;
  titleCell.style = titleStyle;
  worksheet.getRow(1).height = 30;

  // 2. Filters
  let filterText = `Filtres - Type: ${filters.type === 'all' ? 'Tous' : filters.type}`;
  worksheet.mergeCells('C2:G2');
  const filterCell = worksheet.getCell('C2');
  filterCell.value = filterText;
  filterCell.style = {
    font: { name: 'Arial', size: 11, italic: true, color: { argb: 'FF475569' } },
    alignment: { horizontal: 'center', vertical: 'middle' }
  };
  worksheet.getRow(2).height = 20;

  worksheet.addRow([]);

  // 3. Headers
  const headerRow = worksheet.addRow([
    '', '',
    t('operations.budget_line'),
    t('operations.no'),
    t('operations.date'),
    t('operations.description'),
    t('operations.amount')
  ]);

  for(let col = 3; col <= 7; col++) {
    headerRow.getCell(col).style = headerStyle;
  }

  // 4. Data
  if (operations.length === 0) {
    const emptyRow = worksheet.addRow(['', '', t('operations.no_operations')]);
    worksheet.mergeCells(`C${emptyRow.number}:G${emptyRow.number}`);
    emptyRow.getCell(3).style = { alignment: { horizontal: 'center' }, font: { italic: true, color: { argb: 'FF64748B' } } };
  } else {
    let total = 0;
    operations.forEach(op => {
      const amount = op.debit > 0 ? -op.debit : op.credit;
      total += amount;
      const color = op.debit > 0 ? 'FFDC2626' : 'FF16A34A';
      const blCode = op.ligne_budgetaire_id ? `${op.ligne_budgetaire_id.code} - ${op.ligne_budgetaire_id.intitule}` : '-';
      
      const row = worksheet.addRow([
        '', '',
        blCode,
        op.numero_operation,
        new Date(op.date).toLocaleDateString(),
        op.libelle,
        amount
      ]);
      
      row.getCell(3).alignment = { horizontal: 'left' };
      row.getCell(4).alignment = { horizontal: 'center' };
      row.getCell(5).alignment = { horizontal: 'center' };
      row.getCell(6).alignment = { horizontal: 'left' };
      row.getCell(7).alignment = { horizontal: 'right' };
      row.getCell(7).numFmt = '#,##0.00';
      row.getCell(7).font = { color: { argb: color }, bold: true };
      
      for(let col = 3; col <= 7; col++) {
        row.getCell(col).border = { top: { style: 'thin', color: { argb: 'FFE2E8F0' } }, bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } } };
      }
    });

    // 5. Total Row
    worksheet.addRow([]);
    const totalRow = worksheet.addRow(['', '', '', '', '', 'TOTAL :', total]);
    totalRow.getCell(6).style = { ...titleStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } } };
    totalRow.getCell(7).style = { ...kpiValueStyle, numFmt: '#,##0.00', font: { bold: true, size: 12, color: { argb: total > 0 ? 'FF16A34A' : 'FFDC2626' } } };
  }

  // Generate File
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const safeProjectName = projectName ? projectName.replace(/[^a-z0-9]/gi, '_').toLowerCase() : 'global';
  const fileName = `Journal_${filters.journal}_${safeProjectName}_${new Date().toISOString().split('T')[0]}.xlsx`;
  
  saveAs(blob, fileName);
};

// --- Annexe VII NGO Export ---
export const generateAnnexe7Report = async (reportData, projectName, periodName, t) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Annexe VII');

  // Define Columns
  worksheet.columns = [
    { width: 5 },  // A (Margin)
    { width: 5 },  // B (Margin)
    { width: 40 }, // C (Dépenses)
    { width: 15 }, // D (Unité)
    { width: 15 }, // E (Nbre d'unités)
    { width: 20 }, // F (Valeur unitaire)
    { width: 25 }, // G (Coût total prévisionnel)
    { width: 25 }, // H (Coût total réel)
  ];

  // 1. Title
  worksheet.mergeCells('C1:H1');
  const titleCell = worksheet.getCell('C1');
  titleCell.value = `Modèle de rapport financier (Annexe VII) : ${projectName || 'Global'}`;
  titleCell.style = titleStyle;
  worksheet.getRow(1).height = 30;

  worksheet.addRow([]);

  // 2. Headers
  const headerRow1 = worksheet.addRow(['', '', '', 'Prévisionnel', '', '', '', 'Réel']);
  worksheet.mergeCells(`D${headerRow1.number}:G${headerRow1.number}`);
  headerRow1.getCell(4).style = { ...headerStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } } }; // Blue background
  headerRow1.getCell(8).style = { ...headerStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF047857' } } }; // Green background
  
  const headerRow2 = worksheet.addRow([
    '', '',
    'Dépenses',
    'Unité',
    'Nbre d’unités',
    'Valeur unitaire (MAD)',
    'Coût total (MAD)',
    'Coût total (MAD)'
  ]);

  for(let col = 3; col <= 8; col++) {
    headerRow2.getCell(col).style = headerStyle;
  }

  // 3. Data Categories
  let totalDirectCostsPrevu = 0;
  let totalDirectCostsReel = 0;

  reportData.data.categories.forEach((cat, index) => {
    // Category Header
    const catRow = worksheet.addRow(['', '', `${index + 1}. ${cat.categoryName}`]);
    worksheet.mergeCells(`C${catRow.number}:H${catRow.number}`);
    catRow.getCell(3).style = { font: { bold: true, size: 12, color: { argb: 'FF1E293B' } }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } } };
    
    // Budget Lines
    let catTotalPrevu = 0;
    let catTotalReel = 0;

    if (cat.budgetLines && cat.budgetLines.length > 0) {
      cat.budgetLines.forEach((line) => {
        catTotalPrevu += line.budget_prevu;
        catTotalReel += line.depenses_reelles;
        
        const row = worksheet.addRow([
          '', '',
          `${line.code ? line.code + ' ' : ''}${line.intitule}`,
          line.unite || '-',
          line.nbre_unites || '-',
          line.valeur_unitaire || '-',
          line.budget_prevu,
          line.depenses_reelles
        ]);

        row.getCell(6).numFmt = '#,##0.00';
        row.getCell(7).numFmt = '#,##0.00';
        row.getCell(8).numFmt = '#,##0.00';
        
        for(let col = 3; col <= 8; col++) {
          row.getCell(col).border = { top: { style: 'thin', color: { argb: 'FFE2E8F0' } }, bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } }, left: { style: 'thin', color: { argb: 'FFE2E8F0' } }, right: { style: 'thin', color: { argb: 'FFE2E8F0' } } };
        }
      });
    }

    // Category Subtotal
    totalDirectCostsPrevu += catTotalPrevu;
    totalDirectCostsReel += catTotalReel;

    const subTotalRow = worksheet.addRow([
      '', '',
      `Sous-total ${cat.categoryName}`,
      '', '', '',
      catTotalPrevu,
      catTotalReel
    ]);
    worksheet.mergeCells(`C${subTotalRow.number}:F${subTotalRow.number}`);
    subTotalRow.getCell(3).style = { font: { bold: true, italic: true }, alignment: { horizontal: 'right' } };
    subTotalRow.getCell(7).style = { font: { bold: true }, numFmt: '#,##0.00', fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } } };
    subTotalRow.getCell(8).style = { font: { bold: true }, numFmt: '#,##0.00', fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } } };

    worksheet.addRow([]);
  });

  // 4. Grand Totals (Direct & Indirect)
  const indirectRate = 0.07; // 7% standard
  const indirectCostsPrevu = totalDirectCostsPrevu * indirectRate;
  const indirectCostsReel = totalDirectCostsReel * indirectRate;
  
  const totalEligiblePrevu = totalDirectCostsPrevu + indirectCostsPrevu;
  const totalEligibleReel = totalDirectCostsReel + indirectCostsReel;

  const totalStyle = { font: { bold: true, size: 11 }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCBD5E1' } } };
  const totalValueStyle = { font: { bold: true, size: 11 }, numFmt: '#,##0.00', fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCBD5E1' } } };

  // Subtotal Direct Costs
  const sdRow = worksheet.addRow(['', '', 'Sous-total des coûts directs éligibles', '', '', '', totalDirectCostsPrevu, totalDirectCostsReel]);
  worksheet.mergeCells(`C${sdRow.number}:F${sdRow.number}`);
  sdRow.getCell(3).style = totalStyle;
  sdRow.getCell(7).style = totalValueStyle;
  sdRow.getCell(8).style = totalValueStyle;

  // Indirect Costs
  const idRow = worksheet.addRow(['', '', 'Coûts indirects (maximum 7 %)', '', '', '', indirectCostsPrevu, indirectCostsReel]);
  worksheet.mergeCells(`C${idRow.number}:F${idRow.number}`);
  idRow.getCell(3).style = totalStyle;
  idRow.getCell(7).style = totalValueStyle;
  idRow.getCell(8).style = totalValueStyle;
  
  worksheet.addRow([]);

  // Total Eligible
  const grandTotalRow = worksheet.addRow(['', '', 'Total des coûts éligibles', '', '', '', totalEligiblePrevu, totalEligibleReel]);
  worksheet.mergeCells(`C${grandTotalRow.number}:F${grandTotalRow.number}`);
  grandTotalRow.getCell(3).style = { ...totalStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF94A3B8' } } };
  grandTotalRow.getCell(7).style = { ...totalValueStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF94A3B8' } } };
  grandTotalRow.getCell(8).style = { ...totalValueStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF94A3B8' } } };

  // Generate File
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const safeProjectName = projectName ? projectName.replace(/[^a-z0-9]/gi, '_').toLowerCase() : 'global';
  const fileName = `Annexe_VII_${safeProjectName}_${new Date().toISOString().split('T')[0]}.xlsx`;
  
  saveAs(blob, fileName);
};
