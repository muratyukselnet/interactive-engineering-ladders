#!/bin/sh
# Deploy an indexable copy of public/ to the production Pages project
# (custom domain ladders.muratyuksel.net). Staging keeps its noindex files.
set -eu
cd "$(dirname "$0")/.."
PROJECT="${PAGES_PROJECT:-ladders}"
DOMAIN="https://ladders.muratyuksel.net"
OUT=".prod-build"
rm -rf "$OUT" && cp -R public "$OUT"
# headers: drop the staging noindex line
sed -i '' '/X-Robots-Tag: noindex/d' "$OUT/_headers"
# index: drop meta robots, point og at prod, add canonical + og:url
sed -i '' '/<meta name="robots" content="noindex, nofollow">/d' "$OUT/index.html"
sed -i '' "s#https://ladders-b021-review.pages.dev#$DOMAIN#g" "$OUT/index.html"
sed -i '' "s#<meta property=\"og:image\" content=\"$DOMAIN/og.png\">#<link rel=\"canonical\" href=\"$DOMAIN/\">\\
<meta property=\"og:url\" content=\"$DOMAIN/\">\\
<meta property=\"og:image\" content=\"$DOMAIN/og.png\">#" "$OUT/index.html"
printf 'User-agent: *\nAllow: /\nSitemap: %s/sitemap.xml\n' "$DOMAIN" > "$OUT/robots.txt"
printf '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>%s/</loc></url></urlset>\n' "$DOMAIN" > "$OUT/sitemap.xml"
if grep -rq "noindex\|pages.dev" "$OUT" --include='*.html' --include='_headers' --include='robots.txt' --exclude=404.html; then echo "staging leftovers in prod build" >&2; exit 1; fi
CLOUDFLARE_API_TOKEN="$(security find-generic-password -a harness -s cloudflare-api-token -w)"
export CLOUDFLARE_API_TOKEN
npx --yes wrangler@4.177.0 pages deploy "$OUT" --project-name="$PROJECT" --branch=main --commit-dirty=true
