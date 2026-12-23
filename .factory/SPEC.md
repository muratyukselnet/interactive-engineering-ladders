# B-021 Engineering ladders: v1 scope (Organizer draft, 23 Dec 2026)

Source facts: `INTAKE.md` (this folder), Murat's T8 answer on B-018 (23 Dec: "ladders = a game-like view of engineeringladders.com, subdomain under muratyuksel.net").

## Thesis
One playful screen where an engineer drags five points on a pentagon (technology, system, people, process, influence; 5 levels each) and sees their shape. Shareable as a link and as an image. Part of Murat's engineer brand (B-018), €0, no money hook.

## v1
- **Code home:** the local folder is a 2022 `.idea` stub. Clone `muratyukselnet/interactive-engineering-ladders` here, keep its history, rebuild on top.
- **Signature interaction:** drag each vertex of the pentagon directly (touch first), the shape morphs with a soft snap per level. Optional ghost outlines of typical role shapes (developer, tech lead, staff, EM...) only if derived without copying upstream role text, see Licence.
- **Share:** state in the URL (as today) plus a "Share image" PNG of your shape (Web Share API, download fallback). Opening a shared link can overlay your own shape for comparison.
- **Look:** C brand from B-018 (`/Users/muratyuksel/Projects/b018-muratyuksel-net`), minimal text, one line of credit.
- **Licence:** upstream `jorgef/engineeringladders` is Apache-2.0. Keep visible credit "Based on Engineering Ladders by Jorge Fioranelli" with link, add LICENSE (own code) + NOTICE. Do not copy role descriptions.
- **Hosting:** new Cloudflare Pages deploy with a correct output dir; staging `*.pages.dev` noindex first; later `ladders.muratyuksel.net` once Murat likes it. Disable the broken GitHub Pages and the old 500-ing Pages project (or point it at the new build).
- **Analytics:** none, or cookie-free Cloudflare Web Analytics.

## Guardrail
Individual self-reflection only. No team, org, manager, assessment or hiring features, no "rate your team" copy (employer non-compete; Murat cleared the individual tool on 23 Dec).

## Cut to v2
Fold into valid.dev (BL-937), accounts, saved history, role-text pages.

## Milestones
M1 drag pentagon + URL state, M2 edge cases (bad URL params, keyboard), M3 look + share image at 390/728/1240, M4 staging deploy + Murat phone check task.
