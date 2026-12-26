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

The product component now reads `products` from Firestore and retains its bundled catalog as a fallback. The reviews component reads `reviews` from Firestore and displays only documents with `approved: true`; bundled testimonials remain a fallback. Create documents in the Firebase console using the shapes below. Keep the fallback until you verify every item and review is seeded.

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


## Netlify order writes

- The Firebase Web app config remains in `src/environments/`; it is public client configuration and does not contain Admin credentials.
- Orders are written by `netlify/functions/save-order.js` with Firebase Admin. Add `FIREBASE_SERVICE_ACCOUNT_JSON` in **Netlify → Project configuration → Environment variables**, scoped to Functions (and the deploy contexts you use). Set its value to the full service-account JSON as one JSON string. Do not put it in Angular environment files, `.env` files committed to Git, or the repository.
- The function writes only to `orders` and sets `status: "pending"` on the server. Firestore rules can continue to deny all browser access to orders; Admin SDK bypasses those rules.
- Redeploy after setting the variable. Missing or malformed credentials make the endpoint return an error without exposing credential details.

## Cart and order privacy
- Cart contents currently remain in browser localStorage. This is intentional for guest carts: putting personal cart state in a shared public database would be unsafe and requires sign-in/user-scoped rules.
- Checkout opens WhatsApp and submits orders to the Netlify function, which validates the request shape and saves it to Firestore. The function currently accepts guest submissions and trusts submitted item prices; before relying on it as a fraud-resistant checkout, add server-side price lookup and abuse protection.
- Firebase Web API config is public client configuration, not a secret. Firestore rules must enforce permissions; never rely on hiding buttons or frontend checks.

## Suggested first test documents
Create one `products` document per catalog item, with the document ID matching `idBase`. For example, `evaraa-breeze`:
```json
{
  "idBase": "evaraa-breeze",
  "title": "Breeze",
  "subtitle": "Eau De Parfum",
  "description": "A fresh and aromatic composition blending marine coolness with herbs and woods.",
  "dataName": "Fresh",
  "images": ["assets/images/evaraa/breeze.png", "assets/images/evaraa/about-collection.png"],
  "accords": ["Fresh", "Citrus", "Aquatic", "Ozonic"],
  "notes": {
    "top": "Sea Water, Lavender, Mint, Green Notes, Rosemary, Calone, Coriander",
    "middle": "Sandalwood, Neroli, Geranium, Jasmine",
    "base": "Musk, Oakmoss, Cedar, Tobacco, Ambergris"
  },
  "sizes": [{"label": "20 ml", "price": 399}, {"label": "50 ml", "price": 799}]
}
```
