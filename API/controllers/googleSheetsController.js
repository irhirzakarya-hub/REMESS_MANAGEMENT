const { google } = require('googleapis');
const path = require('path');
const JournalOperation = require('../models/JournalOperation');
const fs = require('fs');

// Function to get the authenticated Google Sheets API client
const getSheetsClient = () => {
  try {
    const keyPath = path.join(__dirname, '..', 'credentials.json');
    if (!fs.existsSync(keyPath)) {
      throw new Error('Google Cloud credentials.json not found in API folder.');
    }
    const auth = new google.auth.GoogleAuth({
      keyFile: keyPath,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
    return google.sheets({ version: 'v4', auth });
  } catch (error) {
    console.error('Google Sheets Auth Error:', error.message);
    throw new Error('Missing or invalid Google Cloud credentials.json');
  }
};

exports.syncOperations = async (req, res, next) => {
  try {
    const { spreadsheetId, projectId } = req.body;

    if (!spreadsheetId) {
      return res.status(400).json({ success: false, error: 'Spreadsheet ID is required' });
    }

    // Prepare query (filter by project if provided)
    const query = { statut: 'valide' };
    if (projectId && projectId !== 'all') {
      query.projectId = projectId;
    }

    // Fetch operations
    const operations = await JournalOperation.find(query)
      .populate('projectId', 'nom')
      .populate('ligne_budgetaire_id', 'code intitule')
      .lean();

    if (operations.length === 0) {
      return res.status(404).json({ success: false, error: 'No operations found to sync' });
    }

    const sheets = getSheetsClient();

    // Dynamically get the first sheet's name and ID
    const sheetMetadata = await sheets.spreadsheets.get({
      spreadsheetId,
    });
    const firstSheet = sheetMetadata.data.sheets[0];
    const sheetId = firstSheet.properties.sheetId;
    const firstSheetName = firstSheet.properties.title;
    const range = `'${firstSheetName}'!A:G`;

    // 1. Prepare data rows (Matching Excel Export)
    // Row 1: Title
    // Row 2: Filters
    // Row 3: Empty
    // Row 4: Headers
    const projectNameStr = operations.length > 0 && operations[0].projectId ? operations[0].projectId.nom : 'Global';
    
    let allRows = [
      ['', '', `Journal Général - ${projectNameStr}`], // Row 1 (Title in C1)
      ['', '', `Filtres - Type: Tous`], // Row 2 (Filters in C2)
      [], // Row 3
      ['', '', 'Ligne Budgétaire', 'N° Opération', 'Date', 'Description', 'Montant'] // Row 4 (Headers)
    ];

    let totalAmount = 0;
    operations.forEach(op => {
      const amount = op.debit > 0 ? -op.debit : op.credit;
      totalAmount += amount;
      const blCode = op.ligne_budgetaire_id ? `${op.ligne_budgetaire_id.code} - ${op.ligne_budgetaire_id.intitule}` : '-';
      const dateStr = new Date(op.date).toLocaleDateString();

      allRows.push([
        '', '',
        blCode,
        op.numero_operation,
        dateStr,
        op.libelle,
        amount
      ]);
    });

    // Add Total Row
    allRows.push([]);
    allRows.push(['', '', '', '', '', 'TOTAL :', totalAmount]);

    const totalRowsCount = allRows.length;

    // 2. Clear existing data and format
    try {
      // Clear data and formatting using batchUpdate
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        resource: {
          requests: [
            {
              updateCells: {
                range: { sheetId },
                fields: "userEnteredValue,userEnteredFormat"
              }
            }
          ]
        }
      });
    } catch (clearErr) {
      console.log('Clear failed:', clearErr.message);
    }

    // 3. Write Data
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range,
      valueInputOption: 'USER_ENTERED',
      resource: {
        values: allRows,
      },
    });

    // 4. Apply Formatting via batchUpdate
    // Dark Blue: FF1E293B -> RGB(30, 41, 59) -> 30/255=0.117, 41/255=0.16, 59/255=0.23
    // Gray Header: FF334155 -> RGB(51, 65, 85) -> 51/255=0.2, 65/255=0.25, 85/255=0.33
    const batchRequests = [
      // --- Column Widths ---
      { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: 0, endIndex: 2 }, properties: { pixelSize: 40 }, fields: 'pixelSize' } }, // A, B
      { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: 2, endIndex: 3 }, properties: { pixelSize: 280 }, fields: 'pixelSize' } }, // C (Budget Line)
      { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: 3, endIndex: 4 }, properties: { pixelSize: 120 }, fields: 'pixelSize' } }, // D (No)
      { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: 4, endIndex: 5 }, properties: { pixelSize: 100 }, fields: 'pixelSize' } }, // E (Date)
      { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: 5, endIndex: 6 }, properties: { pixelSize: 350 }, fields: 'pixelSize' } }, // F (Description)
      { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: 6, endIndex: 7 }, properties: { pixelSize: 120 }, fields: 'pixelSize' } }, // G (Amount)

      // --- Merge Title & Filter Rows ---
      { mergeCells: { range: { sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 2, endColumnIndex: 7 }, mergeType: 'MERGE_ALL' } },
      { mergeCells: { range: { sheetId, startRowIndex: 1, endRowIndex: 2, startColumnIndex: 2, endColumnIndex: 7 }, mergeType: 'MERGE_ALL' } },

      // --- Format Title Row ---
      {
        repeatCell: {
          range: { sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 2, endColumnIndex: 7 },
          cell: {
            userEnteredFormat: {
              backgroundColor: { red: 0.117, green: 0.16, blue: 0.23 },
              textFormat: { foregroundColor: { red: 1, green: 1, blue: 1 }, bold: true, fontSize: 14 },
              horizontalAlignment: 'CENTER',
              verticalAlignment: 'MIDDLE'
            }
          },
          fields: 'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment)'
        }
      },
      // --- Format Headers ---
      {
        repeatCell: {
          range: { sheetId, startRowIndex: 3, endRowIndex: 4, startColumnIndex: 2, endColumnIndex: 7 },
          cell: {
            userEnteredFormat: {
              backgroundColor: { red: 0.2, green: 0.25, blue: 0.33 },
              textFormat: { foregroundColor: { red: 1, green: 1, blue: 1 }, bold: true },
              horizontalAlignment: 'CENTER'
            }
          },
          fields: 'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment)'
        }
      },
      // --- Format Total Row ---
      {
        repeatCell: {
          range: { sheetId, startRowIndex: totalRowsCount - 1, endRowIndex: totalRowsCount, startColumnIndex: 5, endColumnIndex: 6 }, // "TOTAL :"
          cell: {
            userEnteredFormat: {
              backgroundColor: { red: 0.117, green: 0.16, blue: 0.23 },
              textFormat: { foregroundColor: { red: 1, green: 1, blue: 1 }, bold: true },
              horizontalAlignment: 'RIGHT'
            }
          },
          fields: 'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment)'
        }
      },
      // --- Format Data Rows Alignment (Center Everything) ---
      {
        repeatCell: {
          range: { sheetId, startRowIndex: 4, endRowIndex: totalRowsCount - 1, startColumnIndex: 2, endColumnIndex: 7 }, // C to G data
          cell: {
            userEnteredFormat: {
              horizontalAlignment: 'CENTER',
              verticalAlignment: 'MIDDLE'
            }
          },
          fields: 'userEnteredFormat(horizontalAlignment,verticalAlignment)'
        }
      },
      // --- Format Description Column Alignment (Left) ---
      {
        repeatCell: {
          range: { sheetId, startRowIndex: 4, endRowIndex: totalRowsCount - 1, startColumnIndex: 5, endColumnIndex: 6 }, // F (Description) data
          cell: {
            userEnteredFormat: {
              horizontalAlignment: 'LEFT',
              verticalAlignment: 'MIDDLE'
            }
          },
          fields: 'userEnteredFormat(horizontalAlignment,verticalAlignment)'
        }
      }
    ];

    // Conditional Formatting for Amount column (G)
    batchRequests.push({
      addConditionalFormatRule: {
        rule: {
          ranges: [{ sheetId, startRowIndex: 4, endRowIndex: totalRowsCount, startColumnIndex: 6, endColumnIndex: 7 }],
          booleanRule: {
            condition: { type: 'NUMBER_GREATER', values: [{ userEnteredValue: '0' }] },
            format: { textFormat: { foregroundColor: { red: 0.086, green: 0.639, blue: 0.29 }, bold: true } } // Green
          }
        },
        index: 0
      }
    });
    batchRequests.push({
      addConditionalFormatRule: {
        rule: {
          ranges: [{ sheetId, startRowIndex: 4, endRowIndex: totalRowsCount, startColumnIndex: 6, endColumnIndex: 7 }],
          booleanRule: {
            condition: { type: 'NUMBER_LESS', values: [{ userEnteredValue: '0' }] },
            format: { textFormat: { foregroundColor: { red: 0.862, green: 0.149, blue: 0.149 }, bold: true } } // Red
          }
        },
        index: 1
      }
    });

    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      resource: { requests: batchRequests }
    });

    return res.status(200).json({
      success: true,
      message: `${operations.length} operations successfully synced to Google Sheets with formatting.`,
    });

  } catch (error) {
    console.error('Google Sheets Sync Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};
