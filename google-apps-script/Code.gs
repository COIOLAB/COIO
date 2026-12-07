/**
 * Google Apps Script Web App to log THE EVARAA cart orders into Google Sheets (exportable as Excel .xlsx).
 *
 * Setup:
 * 1. Create a Google Sheet (https://sheets.new).
 * 2. Open Extensions -> Apps Script and paste this file into Code.gs.
 * 3. Click Deploy -> New deployment -> Select type: Web app.
 * 4. Execute as: "Me", Who has access: "Anyone".
 * 5. Authorize and copy the Web App URL into `src/app/config/order.config.ts` -> `googleSheetsWebhookUrl`.
 */

var SHEET_NAME = 'Orders';

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'ok', message: 'THE EVARAA Orders webhook is active' }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
    }

    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Order ID',
        'Timestamp',
        'Customer Name',
        'Phone',
        'Delivery Address',
        'Notes',
        'Items',
        'Total Qty',
        'Total Amount (INR)',
        'Status'
      ]);
      sheet.getRange(1, 1, 1, 10).setFontWeight('bold');
    }

    sheet.appendRow([
      data.orderId || '',
      data.timestamp || new Date().toISOString(),
      data.customerName || '',
      data.customerPhone || '',
      data.deliveryAddress || '',
      data.notes || '',
      data.itemsSummary || '',
      data.totalItems || 0,
      data.totalAmount || 0,
      'New'
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, orderId: data.orderId || '' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
