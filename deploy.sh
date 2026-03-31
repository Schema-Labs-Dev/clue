#!/bin/bash
# Deploy Clue apps with zero Vercel build minutes
# Builds locally, uploads only artifacts

set -e

echo "=== Deploying Clue ==="

# Main app
echo "→ Building main app locally..."
npx vercel build --prod > /dev/null 2>&1
echo "→ Deploying main app (prebuilt)..."
npx vercel deploy --prebuilt --prod --yes 2>&1 | grep "Aliased:"

# Admin app
echo "→ Building admin app locally..."
cd admin
npx vercel build --prod > /dev/null 2>&1
echo "→ Deploying admin app (prebuilt)..."
npx vercel deploy --prebuilt --prod --yes 2>&1 | grep "Aliased:"
cd ..

echo "=== Done ==="
echo "Main:  https://useclue.com"
echo "Admin: https://admin.useclue.com"
