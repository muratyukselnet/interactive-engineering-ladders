# B-021 Engineering ladders — handover

Updated 2026-12-23 (v1 build run).

## Done (M1 core loop + most of M3 look/share)

- **Staging:** https://ladders-b021-review.pages.dev (Cloudflare Pages project `ladders-b021-review`, direct upload; not Git-connected). It sends `X-Robots-Tag: noindex, nofollow`, `robots.txt` has `Disallow: /`, and both HTML pages carry meta robots noindex. **Never promote or launch from this URL.**
- Plain static site in `public/` (no build step): SVG chart, vanilla JS (`app.js`), self-hosted brand fonts (Anton, DM Sans, Caveat; OFL), strict CSP in `_headers`.
- **Signature interaction:** grab any corner, or sweep around the chart to paint several axes in one stroke. Corners snap magnetically to levels, release with a springy overshoot that wobbles the neighbours, give a haptic tick, light the current ring and turn the headline into a big readout of the level word.
- Keyboard: each corner is a `role=slider` (arrows, PageUp/PageDown, Home/End, 1–5) with `aria-valuetext` like "designs, 2 of 5". Reduced motion is respected.
- URL state: `?s=33222` (levels 1–5 in the order technology, system, people, process, influence) and optional `&vs=…` for a shared shape. 2022 links (`?technology=masters&…`) convert automatically. Your own shape is kept in localStorage (`ladders.mine`).
- Overlay: opening someone's link while you have your own shape shows theirs as a dashed lilac ghost behind yours. The "Shared shape ×" chip hides it.
- Share: "Share image" makes a 1080×1350 PNG poster and uses the Web Share API with files, otherwise downloads it. "Copy link" copies `/?s=…`. OG image `public/og.png` is 1200×630.
- Licence: `LICENSE` (MIT, own code) and `NOTICE` (Engineering Ladders by Jorge Fioranelli, Apache-2.0: only the pentagon idea and the axis/level names are used, no role descriptions). The visible footer credit links to engineeringladders.com.
- Individual self-reflection only: no team, manager, assessment or hiring wording or features. Role presets were left out on purpose.

## Run, test, deploy

```sh
npm install                    # once; Playwright browsers: npx playwright install chromium-headless-shell webkit
npm run serve                  # local server with the _headers CSP
npm test                       # smoke, chromium + webkit (15 checks each)
BASE_URL=https://ladders-b021-review.pages.dev node tests/smoke.mjs webkit   # against a deployed site
npm run screens                # docs/screens/* at 390/728/1240 in both engines, plus public/og.png
npm run deploy:staging         # wrangler direct upload; token read from Keychain, never printed
```

After a deploy, compare the served files with `public/` (shasum) until they match twice in a row. Edge copies can be stale for a minute.

## Remaining (M2/M3/M4)

- M4: Murat checks the staging URL on his own phone (drag, sweep, share sheet on iOS/Android).
- Real-device touch tuning: hit radius, sweep hysteresis, vibration strength (iOS Safari has no `navigator.vibrate`).
- On phones there is empty space between the buttons and the footer; optional tightening.
- Share poster: check how it looks in real feeds (LinkedIn/Bluesky crop) and adjust the size if needed.
- Optional: cookie-free analytics (only if needed for gates; it needs a CSP `connect-src` change).
- Optional: one-line desktop hint (it wraps to two lines at 1240 px).

## Production switch (only after the `go_live_gtm` card is approved)

1. Remove `X-Robots-Tag` from `public/_headers`, the meta robots from `index.html` and `404.html`, and set `robots.txt` to `Allow: /` plus a sitemap if wanted.
2. Point `og:image`/`og:url` at the production domain.
3. Attach `ladders.muratyuksel.net` to a Pages project (this one or a new prod one). DNS was not touched in this run.

## Disable later (left untouched on purpose)

- Old Cloudflare Pages project `interactive-engineering-ladders` (https://interactive-engineering-ladders.pages.dev returns 500, Git-connected to this repo). It is **not visible with the harness token's account**, so it probably sits in another Cloudflare login. Pushing `main` may trigger a build there.
- GitHub Pages on this repo (source `main` /, https://muratyukselnet.github.io/interactive-engineering-ladders/ returns 404): Settings → Pages → Source: None.
- `ladders.muratyuksel.net` does not resolve right now.
