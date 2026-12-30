const assert = require('node:assert/strict');
const { test } = require('node:test');
const Module = require('node:module');

const writes = [];
let selectedDatabaseId;
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'firebase-admin/app') {
    return {
      getApps: () => [],
      initializeApp: options => ({ name: '[DEFAULT]', options }),
      cert: serviceAccount => serviceAccount
    };
  }

  if (request === 'firebase-admin/firestore') {
    return {
      getFirestore: (app, databaseId) => {
        selectedDatabaseId = databaseId;
        return {
        collection: name => ({
          doc: id => ({
            create: async data => writes.push({ app, name, id, data })
          })
        })
        };
      }
    };
  }

  return originalLoad.call(this, request, parent, isMain);
};

const { handler } = require('../netlify/functions/save-order.js');

const validOrder = {
  orderId: 'EVARAA-20261226-1234',
  timestamp: '2026-12-26T12:00:00.000Z',
  customerName: 'Local Test',
  customerPhone: '1234567890',
  deliveryAddress: 'Test address',
  notes: '',
  items: [{ id: 'breeze', title: 'Breeze', category: 'Fresh', unitPrice: 799, quantity: 1, lineTotal: 799 }],
  itemsSummary: 'Breeze x1 (₹799)',
  totalItems: 1,
  totalAmount: 799,
  currency: 'INR'
};

test('save-order validates POST requests and writes an order with pending status', async () => {
  process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({
    project_id: 'local-test',
    client_email: 'local-test@example.invalid',
    private_key: 'local-test-only'
  });

  let response = await handler({ httpMethod: 'GET', body: '' });
  assert.equal(response.statusCode, 405);

  response = await handler({ httpMethod: 'POST', body: '{' });
  assert.equal(response.statusCode, 400);

  response = await handler({ httpMethod: 'POST', body: JSON.stringify(validOrder) });
  assert.equal(response.statusCode, 200);
  assert.equal(JSON.parse(response.body).ok, true);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].name, 'orders');
  assert.equal(writes[0].id, validOrder.orderId);
  assert.equal(writes[0].data.status, 'pending');
  assert.equal(selectedDatabaseId, 'default');

  process.env.FIREBASE_SERVICE_ACCOUNT_JSON = '';
  response = await handler({ httpMethod: 'POST', body: JSON.stringify(validOrder) });
  assert.equal(response.statusCode, 503);
  assert.match(JSON.parse(response.body).error, /credentials are not configured/i);
});
