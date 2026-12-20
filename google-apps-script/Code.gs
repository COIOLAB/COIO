/**
 * Google Apps Script order-sheet logger.
 *
 * WARNING: An Apps Script web app deployed for public browser access is not an
 * authenticated order API and can still be abused. Do not deploy this endpoint
 * publicly for production order intake. Use a trusted backend with auth and
 * rate limiting. This script adds basic validation and formula-injection
 * mitigation only; it does not prevent public spam or prove an order is real.
 *
 * Deployment notes:
 * - Create from inside the target Google Sheet (Extensions -> Apps Script), or
 *   set Script Property `SPREADSHEET_ID` if deployed standalone.
 * - Deploy as Web app with Execute as: "Me" and Who has access: "Anyone".
 */
var SHEET_NAME = 'Orders';
var MAX_FIELD_LENGTH = 2000;

function getTargetSpreadsheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) {
    return ss;
  }
  var spreadsheetId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  return spreadsheetId ? SpreadsheetApp.openById(spreadsheetId) : null;
}

function plainText(value, maxLength) {
  var text = String(value == null ? '' : value).slice(0, maxLength || MAX_FIELD_LENGTH);
  // Prevent spreadsheet formula interpretation of untrusted strings.
  return /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
}

function doGet() {
  var sheetReady = false;
  try {
    sheetReady = Boolean(getTargetSpreadsheet_());
  } catch (_err) {
    sheetReady = false;
  }

  return ContentService
    .createTextOutput(JSON.stringify({
      status: 'ok',
      message: 'THE EVARAA Orders webhook is active',
      sheetReady: sheetReady
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '';
    if (!raw || raw.length > 20000) {
      throw new Error('Missing or oversized request body');
    }

    var data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Invalid order payload');
    }

    var name = plainText(data.customerName, 120);
    var phone = plainText(data.customerPhone, 40);
    var address = plainText(data.deliveryAddress, 500);
    var notes = plainText(data.notes, 1000);
    var orderId = plainText(data.orderId, 80);
    var timestamp = plainText(data.timestamp, 80);
    var summary = plainText(data.itemsSummary, 2000);
    var totalItems = Number(data.totalItems);
    var totalAmount = Number(data.totalAmount);

    if (!name || !phone || !address || !orderId || !summary) {
      throw new Error('Required order fields are missing');
    }
    if (!/^EVARAA-[0-9]{8}-[0-9]{4}$/.test(orderId)) {
      throw new Error('Invalid order ID');
    }
    if (!Number.isInteger(totalItems) || totalItems < 1 || totalItems > 1000) {
      throw new Error('Invalid item quantity');
    }
    if (!Number.isFinite(totalAmount) || totalAmount < 0 || totalAmount > 10000000) {
      throw new Error('Invalid order total');
    }

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var ss = getTargetSpreadsheet_();
      if (!ss) {
        throw new Error('Spreadsheet is not linked');
      }

      var sheet = ss.getSheetByName(SHEET_NAME);
      if (!sheet) {
        sheet = ss.insertSheet(SHEET_NAME);
      }

      if (sheet.getLastRow() === 0) {
        sheet.appendRow([
          'Order ID', 'Timestamp', 'Customer Name', 'Phone', 'Delivery Address',
          'Notes', 'Items', 'Total Qty', 'Total Amount (INR)', 'Status'
        ]);
        sheet.getRange(1, 1, 1, 10).setFontWeight('bold');
      }

      sheet.appendRow([
        orderId, timestamp || new Date().toISOString(), name, phone, address,
        notes, summary, totalItems, totalAmount, 'New'
      ]);
    } finally {
      lock.releaseLock();
    }

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, orderId: orderId }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    // Avoid returning stack traces or spreadsheet details to untrusted callers.
    var safeError = err && err.message === 'Spreadsheet is not linked'
      ? 'Order sheet is not configured'
      : 'Invalid order request';
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: safeError }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
