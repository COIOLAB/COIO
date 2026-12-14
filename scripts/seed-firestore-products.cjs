/**
 * One-time Firestore catalog seeder.
 *
 * Setup:
 *   npm install --save-dev firebase-admin
 *   Set GOOGLE_APPLICATION_CREDENTIALS to a Firebase service-account JSON file
 *   outside this repository, and set FIREBASE_PROJECT_ID to your project ID.
 * Run:
 *   node scripts/seed-firestore-products.cjs
 *
 * Never commit the service-account key. This script replaces docs in products
 * using each catalog item's idBase as the document ID.
 */
const fs = require('node:fs');
const path = require('node:path');
const { applicationDefault, initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) {
  throw new Error('Set FIREBASE_PROJECT_ID to your Firebase project ID.');
}
if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  throw new Error('Set GOOGLE_APPLICATION_CREDENTIALS to a service-account JSON file outside this repo.');
}

initializeApp({ credential: applicationDefault(), projectId });
const db = getFirestore('default');
const catalogPath = path.join(__dirname, '..', 'firebase', 'products.seed.json');
const products = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));

async function main() {
  if (!Array.isArray(products) || products.length !== 12) {
    throw new Error('Expected exactly 12 catalog products in products.seed.json.');
  }

  const batch = db.batch();
  for (const product of products) {
    if (!product.idBase || !Array.isArray(product.sizes) || !product.sizes.length) {
      throw new Error('Invalid catalog entry: ' + JSON.stringify(product));
    }
    batch.set(db.collection('products').doc(product.idBase), product);
  }
  await batch.commit();
  console.log(`Seeded ${products.length} products into Firestore collection "products".`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
