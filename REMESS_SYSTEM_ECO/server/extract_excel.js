const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

const xlsxPath = path.join(__dirname, '..', 'VF JUIN 2026 AMUSSU Annexe VII Modèle de rapport financier (1).xlsx');
const workbook = XLSX.readFile(xlsxPath);

// Extract ALL rows from "Journal de dépenses" 
const sheet = workbook.Sheets['Journal de dépenses'];
const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

// Show headers
console.log('=== HEADERS ===');
for (let i = 0; i < 8; i++) {
  console.log(`Row ${i}: ${JSON.stringify(data[i])}`);
}

// Show ALL data rows
console.log('\n=== ALL DATA ROWS ===');
for (let i = 8; i < data.length; i++) {
  const row = data[i];
  if (row && row.some(cell => cell !== '')) {
    console.log(`Row ${i}: ${JSON.stringify(row)}`);
  }
}
