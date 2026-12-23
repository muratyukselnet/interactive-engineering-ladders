# INTAKE: interactive-engineering-ladders (audit 2026-12-23, read-only)

Local folder `pentagon-engineering-ladders` holds only a 2022 `.idea/` stub (no code, no git). Real code: GitHub `muratyukselnet/interactive-engineering-ladders` (public, **no licence set**). Read via a temp clone in the session scratchpad; nothing cloned here.

## State
Finished 2022 hobby tool, untouched since 2022-08-27 (14 commits, last "https link for engineeringladders"). An interactive version of the "pentagon" (5 axes: technology, influence, system, process, people; 5 levels each) from Jorge Fioranelli's engineeringladders.com. Click a level per axis, copy a link to the selected levels.

## Stack
Plain static HTML (`public/index.html`), vanilla JS (`public/js/interaction.js`, ~500 lines), Tailwind 3 CLI build to `public/dist.css` (committed), `@tailwindcss/forms`. No framework, no tests, no CI workflow (no `.github/`).

## Hosting / live URL
- **Cloudflare Pages** project `interactive-engineering-ladders` (Git-connected, branch `main`). Only deploy ever: 2022-08-27, status "success". Build config: no build command, root dir `public`, no output dir. URL `https://interactive-engineering-ladders.pages.dev` returns **HTTP 500** (empty body) for `/` and `/js/interaction.js`; the deployment hash URL does the same.
- **GitHub Pages** is also enabled (`main` branch, `/` root). `https://muratyukselnet.github.io/interactive-engineering-ladders/` returns **404** because `index.html` lives in `public/`. It works only at `/interactive-engineering-ladders/public/` (200).
- `pentagon-engineering-ladders.pages.dev` does not exist.

## What's broken ("failing")
No CI runs exist, so "failing" = the sites. Causes:
1. Cloudflare: the 2022 deployment now answers 500 (likely a stale 2022-era Pages asset deployment with root_dir `public` and no output dir). Not diagnosable further from here; fix is a fresh deployment with a proper config.
2. GitHub Pages: wrong publish folder (root instead of `public/`).
3. Tailwind CSS is committed, never rebuilt in CI; dependencies are 2022-era.

## Licence / attribution of engineeringladders.com content
- Upstream repo `jorgef/engineeringladders` (the site's source: role pages, charts) is **Apache-2.0** (LICENSE in repo; site served via GitHub Pages from it, CNAME engineeringladders.com).
- Murat's repo has no LICENSE or NOTICE file. The page credits "Jorge Fioranelli" with a link to www.engineeringladders.com. The JS contains only axis/level slugs (no copied descriptions found), so it looks like an original implementation of the visual idea.
- Apache-2.0 allows reuse and derivatives with attribution, a copy of the licence and a statement of changes for copied material; trademark/name is not granted. Safe path: keep the visible credit, link to upstream, add a LICENSE/NOTICE, and do not copy role text unless Apache terms are met. This is not legal advice.

## Money
None. No ads, no affiliate links, no analytics.

## Reusable parts
The pentagon interaction (5 axes x 5 levels, shareable link) is the useful piece. A richer version already exists in valid.dev (`/app/engineering-ladders`, `src/components/tools/engineering-ladders.tsx`, 449 lines; it links to engineeringladders.com pages 43 times but names no author and has no Apache notice). Pentagon + licence question therefore overlaps with valid.dev.

## Top 3 next steps
1. Decide fate: fold into valid.dev (where a version exists) or relaunch standalone. If standalone: redeploy to Pages with output dir `public` (or move files to root) so the URL works; fix GitHub Pages or disable it.
2. Add Apache-2.0 attribution (NOTICE + footer credit) both here and in valid.dev's ladders tool.
3. Park it: no money hook and no HR-for-enterprises link, so only revive it as a free traffic piece that points to a paid or affiliate product.
