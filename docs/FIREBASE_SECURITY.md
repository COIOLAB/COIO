# Firebase security and deployment

## Deploy the rules

The repository now contains `firestore.rules` and `firebase.json`.

From the project root, deploy to the intended Firebase project:

```bash
firebase deploy --only firestore:rules --project evaraa-9f61a
```

Confirm the selected project in the Firebase Console before deploying.

## Order authentication requirement

Client-side Firestore order creation is restricted to an authenticated customer whose UID is stored as `customerUid`. The storefront currently supports WhatsApp checkout but does not implement a customer sign-in flow. Consequently, anonymous checkout continues to open WhatsApp, while Firestore order logging is intentionally skipped until Firebase Authentication is implemented and the customer is signed in.

Do not weaken the order rule to allow unauthenticated writes to make the current client write succeed. For production order capture, prefer a trusted Cloud Function or other server endpoint that validates the cart, prices, inventory and customer identity before creating the order. Client updates/deletes to orders remain denied.

## Review publishing

The client may create a review only while authenticated. New reviews must have `approved: false`; only trusted backend/admin processes should approve them. The storefront queries only documents where `approved == true`.

## Secret handling

Never commit Firebase service-account JSON, private keys, or admin credentials. If a service-account key was previously exposed, revoke/rotate it in Google Cloud IAM and remove it from repository history as appropriate. The Firebase web configuration is public client configuration and must be protected by Authentication, Firestore Rules, App Check and appropriate API restrictions—not treated as a server secret.
