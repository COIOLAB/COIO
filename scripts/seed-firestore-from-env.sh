#!/usr/bin/env bash
set -euo pipefail

# Run from the COIO repository root.
ENV_TS="src/environments/environment.ts"
SEED_JSON="firebase/products.seed.json"
SEED_SCRIPT="scripts/seed-firestore-products.cjs"

if [[ ! -f "$ENV_TS" ]]; then
  echo "ERROR: $ENV_TS not found. Run this script from the repo root."
  exit 1
fi
if [[ ! -f "$SEED_JSON" || ! -f "$SEED_SCRIPT" ]]; then
  echo "ERROR: Firestore seed JSON/script missing."
  exit 1
fi

# Extract Firebase projectId from Angular environment.ts
PROJECT_ID="$(sed -nE 's/^[[:space:]]*projectId:[[:space:]]*"([^"]+)".*/\1/p' "$ENV_TS" | head -n 1)"
if [[ -z "$PROJECT_ID" ]]; then
  echo "ERROR: Could not extract firebase.projectId from $ENV_TS"
  exit 1
fi

# Service-account key must be kept outside the repo and not committed.
if [[ -z "${GOOGLE_APPLICATION_CREDENTIALS:-}" ]]; then
  read -r -p "Path to Firebase service-account JSON (outside repo): " KEY_PATH
  if [[ ! -f "$KEY_PATH" ]]; then
    echo "ERROR: Service-account file not found: $KEY_PATH"
    exit 1
  fi
  export GOOGLE_APPLICATION_CREDENTIALS="$(realpath "$KEY_PATH")"
fi

export FIREBASE_PROJECT_ID="$PROJECT_ID"

echo "Firebase project from environment.ts: $FIREBASE_PROJECT_ID"
echo "Service account: $GOOGLE_APPLICATION_CREDENTIALS"
echo "This will create/update documents in Firestore collection 'products'."
read -r -p "Continue? Type YES to proceed: " CONFIRM
if [[ "$CONFIRM" != "YES" ]]; then
  echo "Cancelled."
  exit 0
fi

# Install Admin SDK locally if it is not already installed.
if ! node -e "require.resolve('firebase-admin')" >/dev/null 2>&1; then
  npm install --save-dev firebase-admin
fi

node "$SEED_SCRIPT"
