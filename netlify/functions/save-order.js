const MAX_BODY_BYTES = 64 * 1024;
const ORDER_ID_PATTERN = /^EVARAA-\d{8}-\d{4}$/;

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload)
  };
}

function isValidOrder(order) {
  return Boolean(
    order &&
    typeof order === 'object' &&
    ORDER_ID_PATTERN.test(order.orderId) &&
    typeof order.timestamp === 'string' &&
    Number.isFinite(Date.parse(order.timestamp)) &&
    typeof order.customerName === 'string' && order.customerName.trim().length > 0 && order.customerName.length <= 120 &&
    typeof order.customerPhone === 'string' && order.customerPhone.trim().length > 0 && order.customerPhone.length <= 40 &&
    typeof order.deliveryAddress === 'string' && order.deliveryAddress.trim().length > 0 && order.deliveryAddress.length <= 1000 &&
    typeof order.notes === 'string' && order.notes.length <= 2000 &&
    Array.isArray(order.items) && order.items.length > 0 && order.items.length <= 50 &&
    order.items.every(item =>
      item &&
      typeof item.id === 'string' && item.id.length <= 160 &&
      typeof item.title === 'string' && item.title.length > 0 && item.title.length <= 200 &&
      typeof item.category === 'string' && item.category.length <= 100 &&
      Number.isFinite(item.unitPrice) && item.unitPrice >= 0 &&
      Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 100 &&
      Number.isFinite(item.lineTotal) && item.lineTotal >= 0
    ) &&
    typeof order.itemsSummary === 'string' && order.itemsSummary.length <= 10000 &&
    Number.isInteger(order.totalItems) && order.totalItems > 0 &&
    Number.isFinite(order.totalAmount) && order.totalAmount >= 0 &&
    typeof order.currency === 'string' && order.currency.length <= 8
  );
}

function getOrdersCollection() {
  const rawCredentials = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!rawCredentials) {
    throw new Error('FIREBASE_CREDENTIALS_MISSING');
  }

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(rawCredentials);
  } catch (error) {
    console.error('[save-order] Firebase service-account JSON could not be parsed', {
      message: error instanceof Error ? error.message : 'Invalid JSON.'
    });
    throw new Error('FIREBASE_CREDENTIALS_INVALID_JSON');
  }

  if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error('FIREBASE_CREDENTIALS_INCOMPLETE');
  }

  const { getApps, initializeApp, cert } = require('firebase-admin/app');
  const { getFirestore } = require('firebase-admin/firestore');
  const app = getApps().find(candidate => candidate.name === '[DEFAULT]') || initializeApp({
    credential: cert(serviceAccount),
    projectId: serviceAccount.project_id
  });

  const databaseId = process.env.FIRESTORE_DATABASE_ID || 'default';
  console.info('[save-order] Firestore target', {
    projectId: serviceAccount.project_id,
    databaseId
  });

  return getFirestore(app, databaseId).collection('orders');
}

exports.handler = async event => {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { ok: false, error: 'Method not allowed.' });
  }

  const body = event.body || '';
  if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) {
    return jsonResponse(413, { ok: false, error: 'Order request is too large.' });
  }

  let order;
  try {
    order = JSON.parse(body);
  } catch {
    return jsonResponse(400, { ok: false, error: 'Invalid order payload.' });
  }

  if (!isValidOrder(order)) {
    return jsonResponse(400, { ok: false, error: 'Order payload is missing required fields or contains invalid values.' });
  }

  try {
    await getOrdersCollection().doc(order.orderId).create({
      orderId: order.orderId,
      timestamp: order.timestamp,
      customerName: order.customerName.trim(),
      customerPhone: order.customerPhone.trim(),
      deliveryAddress: order.deliveryAddress.trim(),
      notes: order.notes.trim(),
      items: order.items,
      itemsSummary: order.itemsSummary,
      totalItems: order.totalItems,
      totalAmount: order.totalAmount,
      currency: order.currency,
      status: 'pending'
    });

    return jsonResponse(200, { ok: true, orderId: order.orderId });
  } catch (error) {
    const configurationErrors = {
      FIREBASE_CREDENTIALS_MISSING: 'Firebase Admin credentials are not configured for this deploy context.',
      FIREBASE_CREDENTIALS_INVALID_JSON: 'Firebase Admin credentials must be the raw service-account JSON, without surrounding quotes or code fences.',
      FIREBASE_CREDENTIALS_INCOMPLETE: 'Firebase Admin credentials are missing required fields.'
    };
    const errorMessage = error instanceof Error ? error.message : '';
    if (configurationErrors[errorMessage]) {
      console.error('[save-order] Firebase configuration error', errorMessage);
      return jsonResponse(503, { ok: false, error: configurationErrors[errorMessage] });
    }

    console.error('[save-order] Firestore write failed', {
      code: error && typeof error.code === 'string' ? error.code : undefined,
      message: errorMessage || 'Unknown Firestore error.'
    });
    return jsonResponse(500, { ok: false, error: 'Unable to save the order to Firebase.' });
  }
};
