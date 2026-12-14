# Seed the COIO product catalog into Firestore from Windows PowerShell.
# Run this script from any directory; it locates the repository from this file.
$ErrorActionPreference = "Stop"

$RepoRoot = Split-Path -Parent $PSScriptRoot
$EnvFile = Join-Path $RepoRoot "C:\Users\shubh\OneDrive\Email attachments\Documents\COIO\COIO\scripts\environmentVar.env"
$SeedJson = Join-Path $RepoRoot "firebase/products.seed.json"
$SeedScript = Join-Path $RepoRoot "scripts/seed-firestore-products.cjs"

foreach ($RequiredFile in @($EnvFile, $SeedJson, $SeedScript)) {
    if (-not (Test-Path $RequiredFile -PathType Leaf)) {
        throw "Required file not found: $RequiredFile. Check that this script is in the COIO repository scripts folder."
    }
}

$EnvText = Get-Content $EnvFile -Raw
$ProjectMatch = [regex]::Match($EnvText, 'projectId\s*:\s*"([^"]+)"')
if (-not $ProjectMatch.Success) {
    throw "Could not read Firebase projectId from $EnvFile"
}
$ProjectId = $ProjectMatch.Groups[1].Value

Write-Host "Firebase project from environment.ts: $ProjectId"
Write-Host "You need a Firebase service-account key JSON file stored OUTSIDE this repository."
$KeyPath = Read-Host "Enter full path to service-account JSON"
$KeyPath = $KeyPath.Trim('"')
if (-not (Test-Path $KeyPath -PathType Leaf)) {
    throw "Service-account file not found: $KeyPath"
}
$env:GOOGLE_APPLICATION_CREDENTIALS = (Resolve-Path $KeyPath).Path
$env:FIREBASE_PROJECT_ID = $ProjectId

Write-Host "This will create/update documents in Firestore collection 'products'."
$Confirm = Read-Host "Type YES to continue"
if ($Confirm -cne "YES") {
    Write-Host "Cancelled."
    exit 0
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "Node.js is not installed or not in PATH. Install it from https://nodejs.org/"
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw "npm is not installed or not in PATH. Reinstall Node.js with npm."
}

Push-Location $RepoRoot
try {
    node -e "require.resolve('firebase-admin')" 2>$null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Installing firebase-admin..."
        npm install --save-dev firebase-admin
        if ($LASTEXITCODE -ne 0) { throw "npm install failed." }
    }

    node $SeedScript
    if ($LASTEXITCODE -ne 0) { throw "Firestore seeding failed. Check the error above and your Firebase IAM permissions." }
}
finally {
    Pop-Location
}
