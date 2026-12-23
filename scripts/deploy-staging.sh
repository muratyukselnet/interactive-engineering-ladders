#!/bin/sh
# Deploy public/ to the noindex staging project on Cloudflare Pages.
# Token comes from the macOS Keychain and is never printed.
set -eu
cd "$(dirname "$0")/.."
PROJECT="${PAGES_PROJECT:-ladders-b021-review}"
CLOUDFLARE_API_TOKEN="$(security find-generic-password -a harness -s cloudflare-api-token -w)"
export CLOUDFLARE_API_TOKEN
npx --yes wrangler@4.177.0 pages deploy public --project-name="$PROJECT" --branch=main --commit-dirty=true
