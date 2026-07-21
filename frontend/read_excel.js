import ExcelJS from 'exceljs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function readExcel() {
  const workbook = new ExcelJS.Workbook();
  const filePath = path.join(__dirname, '../VF JUIN 2026 AMUSSU Annexe VII Modèle de rapport financier (2).xlsx');
  
  await workbook.xlsx.readFile(filePath);
  const worksheet = workbook.worksheets[0]; // Get first sheet
  
  let rowCount = 0;
  worksheet.eachRow((row, rowNumber) => {
    if (rowCount < 50) { // Read 50 rows
      console.log(`Row ${rowNumber}:`, JSON.stringify(row.values));
      rowCount++;
    }
  });
}

readExcel().catch(console.error);
