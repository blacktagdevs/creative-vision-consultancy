#!/usr/bin/env bash
# Puts both new designs online as their own Railway services, cvc-quiet and
# cvc-focus, beside the API. Run it on a computer signed in to Railway; run it
# again to update them. It never deploys to, or changes, the api service or the
# database. See "Design versions" in the README.
set -euo pipefail
cd "$(dirname "$0")/.."

API=https://api-production-c4eae.up.railway.app
command -v railway >/dev/null || { echo "The railway command isn't installed: https://docs.railway.com/guides/cli"; exit 1; }
railway whoami || railway login

# This only tells the railway command which project this folder belongs to.
railway link --project "CVC Backend" --environment production --service api

existing=$(railway status --json)
for design in quiet focus; do
  service=cvc-$design
  if ! grep -q "\"$service\"" <<<"$existing"; then
    railway add --service "$service" \
      --variables "VITE_DESIGN=$design" --variables "VITE_API_BASE_URL=$API" --variables "BASE_PATH=/"
  fi
  echo "Building $service. This takes a minute or two."
  railway up --service "$service" --environment production --ci
done

echo
for design in quiet focus; do
  echo "$design:"
  railway domain --service "cvc-$design"
done
