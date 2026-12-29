#!/usr/bin/env bash
# Puts the Quiet motion design online as its own Railway service, cvc-quiet,
# beside the API. Run it on a computer signed in to Railway; run it again to
# update it. It never deploys to, or changes, the api service or the database.
# See "Design versions" in the README.
set -euo pipefail
cd "$(dirname "$0")/.."

SERVICE=cvc-quiet
API=https://api-production-c4eae.up.railway.app
command -v railway >/dev/null || { echo "The railway command isn't installed: https://docs.railway.com/guides/cli"; exit 1; }
railway whoami || railway login

# This only tells the railway command which project this folder belongs to.
railway link --project "CVC Backend" --environment production --service api

if ! railway status --json | grep "\"$SERVICE\"" >/dev/null; then
  railway add --service "$SERVICE" \
    --variables "VITE_DESIGN=quiet" --variables "VITE_API_BASE_URL=$API" --variables "BASE_PATH=/"
fi
echo "Building $SERVICE. This takes a minute or two."
railway up --service "$SERVICE" --environment production --ci
railway domain --service "$SERVICE"
