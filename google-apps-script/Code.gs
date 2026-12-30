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
var BASE_HEADERS = [
  'Order ID', 'Timestamp', 'Customer Name', 'Phone', 'Delivery Address',
  'Notes', 'Items', 'Total Qty', 'Total Amount (INR)', 'Status'
];
var PAYMENT_HEADERS = [
  'Payment Method', 'Payment Status', 'UTR Number', 'Payment Submitted At',
  'Payment Verified At', 'Order Status', 'Payment Access Token'
];

function getTargetSpreadsheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) {
    return ss;
  }
  var spreadsheetId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  return spreadsheetId ? SpreadsheetApp.openById(spreadsheetId) : null;
}

function plainText(value, maxLength) {
  var text = String(value == null ? '' : value).slice(0, maxLength || 2000);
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

function doGet() {
  return jsonOutput({ ok: true, message: 'COIO order endpoint is active' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '';
    if (!raw || raw.length > 20000) throw new Error('Invalid request body');
    var data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid request');
    lock.waitLock(10000);
    var sheet = getOrdersSheet();
    var headers = ensureHeaders(sheet);
    var result;
    if (data.action === 'createOrder') {
      result = createOrder(sheet, headers, data);
    } else if (data.action === 'submitPayment') {
      result = submitPayment(sheet, headers, data);
    } else {
      throw new Error('Unsupported action');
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

function getOrdersSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  return sheet || ss.insertSheet(SHEET_NAME);
}

function ensureHeaders(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, BASE_HEADERS.length).setValues([BASE_HEADERS]);
  }
  var width = Math.max(sheet.getLastColumn(), BASE_HEADERS.length);
  var headers = sheet.getRange(1, 1, 1, width).getValues()[0].map(function (value) {
    return String(value || '').trim();
  });
  PAYMENT_HEADERS.forEach(function (header) {
    if (headers.indexOf(header) === -1) {
      headers.push(header);
      sheet.getRange(1, headers.length).setValue(header);
    }
  });
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  return headers;
}

function column(headers, name) {
  var index = headers.indexOf(name);
  if (index < 0) throw new Error('Required sheet column is missing');
  return index;
}

function createOrder(sheet, headers, data) {
  var order = data.order;
  var token = String(data.paymentAccessToken || '');
  if (!order || typeof order !== 'object' || Array.isArray(order)) throw new Error('Invalid order');
  var orderId = String(order.orderId || '');
  if (!/^EVARAA-[0-9]{8}-(?:[0-9]{4}|[0-9]{8})$/.test(orderId)) throw new Error('Invalid order ID');
  if (!/^[a-f0-9]{64}$/.test(token)) throw new Error('Invalid order access token');

  var name = plainText(order.customerName, 120);
  var phone = plainText(order.customerPhone, 40);
  var address = plainText(order.deliveryAddress, 500);
  var notes = plainText(order.notes, 1000);
  var summary = plainText(order.itemsSummary, 2000);
  var totalItems = Number(order.totalItems);
  var totalAmount = Number(order.totalAmount);
  if (!name || !phone || !address || !summary) throw new Error('Required order fields are missing');
  if (!Number.isInteger(totalItems) || totalItems < 1 || totalItems > 1000) throw new Error('Invalid item quantity');
  if (!Number.isFinite(totalAmount) || totalAmount <= 0 || totalAmount > 10000000) throw new Error('Invalid order total');
  if (!Array.isArray(order.items) || order.items.length < 1 || order.items.length > 100) throw new Error('Invalid order items');
  var computedTotal = 0;
  order.items.forEach(function (item) {
    var price = Number(item.unitPrice);
    var quantity = Number(item.quantity);
    if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(quantity) || quantity < 1 || quantity > 1000) {
      throw new Error('Invalid item details');
    }
    computedTotal += price * quantity;
  });
  if (Math.round(computedTotal * 100) !== Math.round(totalAmount * 100)) throw new Error('Order total mismatch');

  var idCol = column(headers, 'Order ID');
  if (sheet.getLastRow() > 1) {
    var existing = sheet.getRange(2, idCol + 1, sheet.getLastRow() - 1, 1).createTextFinder(orderId).matchEntireCell(true).findNext();
    if (existing) throw new Error('Order already exists');
  }

  var row = new Array(headers.length).fill('');
  row[column(headers, 'Order ID')] = orderId;
  row[column(headers, 'Timestamp')] = plainText(order.timestamp, 80) || new Date().toISOString();
  row[column(headers, 'Customer Name')] = name;
  row[column(headers, 'Phone')] = phone;
  row[column(headers, 'Delivery Address')] = address;
  row[column(headers, 'Notes')] = notes;
  row[column(headers, 'Items')] = summary;
  row[column(headers, 'Total Qty')] = totalItems;
  row[column(headers, 'Total Amount (INR)')] = totalAmount;
  row[column(headers, 'Status')] = 'New';
  row[column(headers, 'Payment Method')] = 'UPI';
  row[column(headers, 'Payment Status')] = 'PENDING';
  row[column(headers, 'Order Status')] = 'AWAITING_PAYMENT';
  row[column(headers, 'Payment Access Token')] = token;
  sheet.appendRow(row);
  return { ok: true, orderId: orderId };
}

function submitPayment(sheet, headers, data) {
  var orderId = String(data.orderId || '');
  var token = String(data.paymentAccessToken || '');
  var utr = String(data.utr || '').trim();
  if (!/^EVARAA-[0-9]{8}-(?:[0-9]{4}|[0-9]{8})$/.test(orderId) || !/^[a-f0-9]{64}$/.test(token)) {
    throw new Error('Invalid order authorization');
  }
  if (!/^[A-Za-z0-9/-]{6,35}$/.test(utr)) throw new Error('Invalid UTR format');

  var idCol = column(headers, 'Order ID');
  if (sheet.getLastRow() < 2) throw new Error('Order not found');
  var found = sheet.getRange(2, idCol + 1, sheet.getLastRow() - 1, 1)
    .createTextFinder(orderId).matchEntireCell(true).findNext();
  if (!found) throw new Error('Order not found');
  var rowNumber = found.getRow();
  var row = sheet.getRange(rowNumber, 1, 1, headers.length).getValues()[0];
  if (String(row[column(headers, 'Payment Access Token')]) !== token) throw new Error('Order authorization failed');
  if (String(row[column(headers, 'Payment Status')]) !== 'PENDING') throw new Error('Payment details have already been submitted');

  var utrColumn = column(headers, 'UTR Number');
  if (sheet.getLastRow() > 1) {
    var duplicate = sheet.getRange(2, utrColumn + 1, sheet.getLastRow() - 1, 1)
      .createTextFinder(utr).matchEntireCell(true).findNext();
    if (duplicate) throw new Error('This UTR has already been submitted');
  }

  var submittedAt = new Date().toISOString();
  sheet.getRange(rowNumber, utrColumn + 1).setValue(plainText(utr, 35));
  sheet.getRange(rowNumber, column(headers, 'Payment Status') + 1).setValue('SUBMITTED');
  sheet.getRange(rowNumber, column(headers, 'Payment Submitted At') + 1).setValue(submittedAt);
  sheet.getRange(rowNumber, column(headers, 'Order Status') + 1).setValue('AWAITING_PAYMENT');
  return {
    ok: true,
    amount: Number(row[column(headers, 'Total Amount (INR)')]),
    submittedAt: submittedAt
  };
}
