@website/AGENTS.md

# ŚOLE Coffee House & Bar: working rules

- Layout (following `D:\Data\projects\lumi-lane-version2` and `D:\Data\projects\lebon-kumo`): `website/` is the Next.js static site (code in `website/src/`: app, components, lib, data), `backend/` is the Django API + admin (Render free, Supabase Postgres, Brevo email), `scripts/` holds repo-wide commands (`make help`). Paths below are relative to `website/` unless they start with `website/` or `backend/`.
- The original front-end-only build is `D:\Data\projects\sole-site`, kept as it was; this repo is the packaged version with the backend.
- Two website modes (`src/lib/api.ts`): live when `NEXT_PUBLIC_API_BASE_URL` is set (accounts, table bookings, function/catering quote requests, the opening list, pickup orders and The ŚOLE Society go to the backend), demo otherwise (localStorage only). Every feature must keep working in both; the e2e tests run the demo (`npm run build:demo`). The website reaches the backend only through that URL, never a database directly. Components only use the interfaces in `src/lib/store.ts` (`cart`, `bookings`, `societyActions`, `placeOrder`) and `src/lib/auth.ts` (`auth`).
- The server is the authority in live mode: it prices orders from the database, gives stamps and redeems them. Menu item ids are the website's (`<tab>--<name-slug>`); `backend/menu/seed.py` mirrors the website's slugify.
- Website content: the café edits copy and photos in the admin (`backend/content`); `website/scripts/pull-content.mjs` pulls them before every live build and `src/lib/cms.ts` lays them over `src/data/*.json`. Editable fields are listed in `website/cms/fields.json`; after changing it, or the default copy of a listed field, run `npm run content:schema` (a unit test checks). Dishes are looked up by `item.key` (the menu.json name), never `item.name`.
- Hosting: website on Cloudflare Pages (root `website`, `npm run build`, output `out`, headers in `public/_headers`, build settings in the committed `.env.production`), backend on Render free (`backend/render.yaml`, env from `backend/.env.prod`, not committed). The owner pings `/health/` every 5 minutes to keep it awake.
- `../sole-archive/_reference/` (beside the repo) is read-only source material for `npm run images`. Never edit it. No three.js.
- Sister builds (`lebon-kumo`, `lumi-lane-version2`) are architecture references only. Nothing here may look like Le Bon: no light blue, no Le Bon copy, no Le Bon photos. The admin skin (`backend/admin_ui`) is shared, its ŚOLE layer is `admin_ui/static/admin_ui/css/sole.css`.
- Always write **ŚOLE** with the accent (U+015A). Slugs and file names use `sole`.
- Copy comes from the build briefs (SOLE-V2-*.md) and `src/data/*.json` (read through `src/lib/content.ts`, zod-checked). Never invent headlines, slogans, facts, years, reviews, awards, staff names or opening dates. No hard-coded content in components beyond small interface words.
- Demo values carry `demo: true`. `npm run check:content` lists them and exits 1 while any remain (the pre-launch gate).
- Images: AVIF at every width plus one full-size WebP per image as the fallback (`scripts/prune-webp.mjs`, run by `npm run images`).
- Commit locally in logical commits. Push only to `https://github.com/sme360dev-max/sole-coffee` main (fast-forward, never force); never to any other repo.
- Gate before every commit of code: `make gate` (backend tests, then `npm run gate` in `website/`: typecheck, lint, unit, demo build, e2e).

## Brand

- Colours: burgundy `#5B1220` (primary), ivory `#F6F0E6` (paper), gold `#B08D57` (lettering on burgundy, 24px and up, or 18.66px bold and up), `#C9A56B` (small text on burgundy), gold-deep `#84643A` (gold text on ivory; never `#B08D57` on ivory), charcoal `#1E1A18` (body), arch-light `#E8B987` (thin LED edge-lines only, 2px at most). Tints and opacity of these only.
- Fonts: Cormorant Garamond 500/600 (display; italic for one accent word at most), Jost 400/500 (UI and body; small caps tracked at 0.3em). Loaded with `next/font/local` from `src/app/fonts/` (`npm run fonts` subsets them, Ś included).
- Print language: ivory paper, thin double gold rule frames, a small ◆ on a hairline as divider, centred serif titles, wide-tracked caps.
- Venue motifs, used sparingly and as real elements: the lit arch (thin warm LED edge-line), the white fluted counter (CSS vertical ribbing), the pleated glass pendant (small SVG, footer only).

## Design rules: never add

These read as "AI-made" or as another venue. Do not add them anywhere, and remove them if you find them:

- Pulsing or status dots, a dot with a halo.
- Emoji, in copy or UI.
- Sparkle icons.
- Floating blurred gradient blobs.
- Glassmorphism.
- Neon or text glow.
- Gradient borders.
- Outlined pill "eyebrow" labels.
- Auto "New" / "Popular" badges.
- Rows of three icon cards.
- Fade-up on every element.
- Bouncy or elastic easing.
- Confetti or particles.
- Lemons, olives, tropical leaves, cartoon mascots.
- The Lounge reference's orange/brown palette or streetwear type.
- Light blue (Le Bon) or any sister-venue styling.

## Compositing and images

- Every cut-out sits on a surface with a soft contact shadow; one light direction (upper-left); no halos; no floating objects.
- No duplicated items that read as copy-paste: vary, rotate within ±8°, jitter, cap counts.
- No lettering baked into images. All brand lettering is live text / SVG added in code.
- No auto-traced line art; no forced decorative photos. If an image doesn't fit the context, leave it out.
- Never show faces or the CCTV dome from the interior photos.

## Performance (part of the build)

- Images: AVIF/WebP at displayed sizes, srcset/sizes, explicit width/height. Hero packaging is preloaded at high priority; everything below the fold is lazy.
- Animate only transform/opacity. One rAF loop for pointer/scroll, passive listeners, no layout reads in loops. Pause loops off-screen and on hidden tabs. No large backdrop-filter or blur. Honour `prefers-reduced-motion` everywhere.
- Targets: Lighthouse desktop ≥ 95; mobile ≥ 85 on home, ≥ 90 elsewhere; CLS < 0.05.
