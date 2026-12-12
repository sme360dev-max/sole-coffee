# ŚOLE website

The Next.js static site for ŚOLE Coffee House & Bar, St Clair, Adelaide: home, menu, booking (table,
function, catering, or the opening list before the doors open), The ŚOLE Society, login and account,
about and visit. Setup, the backend and deployment: [../README.md](../README.md).

## Stack

Next.js 16 (App Router, static export to `out/`), React 19, TypeScript, plain CSS, zod for the content
layer. Vitest for unit tests, Playwright for end-to-end tests. Hosted on Cloudflare Pages.

## Run

```
npm ci
npm run dev          # http://localhost:3220 (live against the API in .env.local)
npm run build        # static export into out/ (live: .env.production points at the Render API)
npm run build:demo   # the browser-only demo (no backend), what e2e runs against
npm test             # unit tests
npm run e2e          # end-to-end tests against out/
npm run gate         # typecheck, lint, unit, demo build, e2e
```

## Where things are

| Path | What |
|---|---|
| `src/data/*.json` | all copy, the menu, business details and image metadata |
| `src/lib/content.ts` | the typed content layer (zod); components never import JSON directly |
| `src/lib/api.ts` | the backend URL and the one `api()` call; `live` is true when it is set |
| `src/lib/store.ts`, `src/lib/auth.ts` | `cart`, `bookings`, `societyActions`, `placeOrder`, `auth`: demo (localStorage) or live (the backend) |
| `src/components/LiveSync.tsx` | live mode: wakes the API, loads admin prices and sold-out items, refreshes the member |
| `public/img/` | the images: AVIF at every width, one full-size WebP fallback each |
| `cms/fields.json` | what the admin's Website content page can edit ([cms/README.md](cms/README.md)) |
| `src/lib/cms.ts`, `scripts/pull-content.mjs` | the café's changes from the admin: pulled before every build, laid over the JSON |

## Pre-launch check

Every placeholder carries `"demo": true` in `src/data/*.json` and shows a dotted gold underline on the
page. `npm run check:content` lists what remains and exits 1 while any does; until then the site stays
`noindex`.

`npm run images` rebuilds `public/img` from the source images kept outside the repo
(`../../sole-archive/_reference/`), then `scripts/prune-webp.mjs` keeps one WebP per image.
