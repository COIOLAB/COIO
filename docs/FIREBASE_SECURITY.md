# Firebase security and deployment

## Deploy the rules

The repository contains `firestore.rules` and `firebase.json`.

From the project root, deploy to the intended Firebase project:

```bash
firebase deploy --only firestore:rules --project evaraa-9f61a
```

Confirm the selected project in the Firebase Console before deploying. This branch does not deploy rules automatically.

## Orders

Browser-side writes to `orders` are denied. Client-submitted prices, quantities and totals are untrusted and can be changed in browser developer tools. WhatsApp checkout remains available.

To enable Firestore order logging, implement a trusted Cloud Function or server endpoint that:
- verifies the customer's Firebase Authentication identity and, where required, phone verification;
- accepts product IDs and quantities rather than trusting client prices;
- loads current product prices and availability from Firestore;
- recalculates totals server-side and validates address/phone fields;
- applies rate limits and idempotency protection;
- writes the order using Admin SDK credentials held only in the server environment.

Do not loosen Firestore rules to permit anonymous or direct browser order writes.

## Review publishing

The client may create a review only while authenticated. New reviews must have `approved: false`; only trusted backend/admin processes should approve them. The storefront queries only documents where `approved == true`.

## Secret handling

Never commit Firebase service-account JSON, private keys, or admin credentials. If a service-account key was previously exposed, revoke it in Google Cloud IAM immediately and issue a replacement only for a trusted server environment. Removing a credential from the latest commit does not erase it from Git history; purge the affected history if the repository must no longer contain the credential. The Firebase web configuration is public client configuration and must be protected by Authentication, Firestore Rules, App Check and appropriate API restrictions—not treated as a server secret.
