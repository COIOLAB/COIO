# Firebase setup for COIO / EVARAA

This branch adds the Firebase JS SDK and a Firestore service. It does not connect to a live project until you add your Firebase Web app config and create Firestore collections.

## 1. Create a Firebase project
1. Open https://console.firebase.google.com/ and sign in.
2. Create a project (or select an existing one).
3. In Project settings, add a Web app and copy its Firebase configuration.
4. Enable **Firestore Database** and choose a region appropriate for your customers (India region if available/appropriate).
5. Paste the Web app configuration into both `src/environments/environment.ts` and `src/environments/environment.prod.ts`.

The Web config is meant for client apps. **Never put a service-account JSON, private key, Admin SDK credential, or other server secret in Angular source code or Git.**

## 2. Install dependencies and run
The Firebase SDK dependency is declared in `package.json`. Run:

```bash
npm install
npm start
```

## 3. Firestore collections
Recommended starting structure:
- `products`: one document per product; document ID should match the existing product ID (e.g. `evaraa-breeze`). Store title, subtitle, description, dataName, images, accords, notes and sizes.
- `reviews`: approved reviews only; avoid allowing anonymous users to publish directly.
- `siteContent`: editable public page content, keyed by section.
- `orders`: order records. Do not allow unrestricted browser writes. Validate products/prices and accept orders through an authenticated Cloud Function or other trusted backend.

Existing product catalog entries are currently defined in `src/app/products/products.component.ts`; they are not standalone JSON files yet. Move that catalog into Firestore documents after creating the collection, then update the product component to load from `FirebaseService.getCollection<CatalogItem>('products')`. Keep a local fallback during migration so the storefront does not disappear if Firebase is unavailable.

## 4. Security rules starter (public catalog read-only)
Use Firestore Rules to protect your data. This is a starting point only; test in Firebase Emulator and adapt before deploying:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /products/{productId} {
      allow read: if true;
      allow write: if false;
    }
    match /siteContent/{contentId} {
      allow read: if true;
      allow write: if false;
    }
    match /reviews/{reviewId} {
      allow read: if resource.data.approved == true;
      allow write: if false;
    }
    match /orders/{orderId} {
      allow read, write: if false;
    }
  }
}
```

These rules make public data readable but prevent client-side admin changes and order writes. Add an authenticated admin path or trusted backend before enabling management features.

## 5. What still needs migration
The Firebase service is generic connectivity groundwork. Product catalog, reviews, site copy, and order workflow still need to be switched over individually, and existing hardcoded content needs to be seeded into Firestore. Firebase cannot import a random JSON file as a collection directly; use the Firebase CLI, an Admin SDK script run locally with private credentials kept outside the repo, or manual document creation. Do not commit credential files.
