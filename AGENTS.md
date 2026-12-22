# The Big Scrub Rainforest Showcase (`bigscrub.com.au`) — Agent Guide

Public conservation showcase and verified native species atlas for **The Big Scrub Rainforest** in North-East NSW (954+ verified native flora, fauna, and rainforest fungi across 13 reserves, interactive Leaflet maps, offline PWA trail guides with GPX/GeoJSON, species matcher, community sightings, and SEO species collections).

## Production Architecture
- **Live URL:** `https://bigscrub.com.au` (`www.bigscrub.com.au`)
- **Cloudflare Worker:** `bigscrub-showcase` (`wrangler.jsonc`)
- **Stack:** Astro 5 + React 19 islands + Tailwind CSS 4 + Leaflet + Hono API (`src/worker/index.ts`), deployed via Cloudflare Workers Static Assets.
- **Cloudflare Bindings:**
  - `DB` — D1 database `bigscrub-db` (`6f740ccb-b3e2-4957-a63b-c684cb9dce9f`, migrations in `migrations/`)
  - `MEDIA` — R2 bucket `bigscrub-media` (Sharp-optimized responsive WebP `400w` & `1000w` CC-BY / CC-BY-SA / CC0 verified photos served via `/media/*` with immutable edge caching)
  - `FTF_SITE` — Cloudflare Service Binding to `fieldtoforest-site` (routes `/contact` and lead subscriptions privately over internal RPC)
- **Worker Routing (`run_worker_first`):** `["/api/*", "/go/*", "/admin/*", "/media/*", "/sitemap*.xml", "/species", "/species/*"]` — keep static marketing/trail pages served straight from Workers Static Assets (`0` Worker invocations) while `/species/*` runs through the Worker for 301 canonical redirects and Edge `HTMLRewriter` SEO metadata.
- **Secrets (in Cloudflare Workers only):** `ADMIN_PASSWORD`, `TURNSTILE_SECRET_KEY`. Never commit secrets.

## Commands (Package Manager: `pnpm`)
```bash
pnpm install
pnpm run typecheck
pnpm run build            # astro build
pnpm run deploy           # astro build && wrangler deploy
pnpm run db:migrate:local
pnpm run db:migrate:remote
pnpm run data:seed        # Rebuild dataset from scripts/build-dataset.ts
pnpm run data:media       # Harvest verified CC-BY/CC0 photos -> WebP -> R2 + D1
pnpm run build:full       # Export D1 snapshot + astro build
```

## Standing Preferences & Decisions
- **Contact Page (`/contact`):** Keep `/contact` as a **clean standalone Turnstile-protected contact form** — do **not** display a direct email address or mention Field to Forest Farm on `/contact`. Submissions route privately via the `FTF_SITE` Service Binding.
- **SEO & Canonicals:** Every `/species/*` collection and species detail page must maintain clean SEO-friendly URLs, canonical `<link rel="canonical">` tags, 301 canonical redirects, and sitemap entries (`/sitemap*.xml`).
- **Media Licensing:** Only use verified open-licensed photographs (iNaturalist Research-Grade CC-BY / CC-BY-SA / CC0 or Wikimedia Commons) with proper attribution stored in `species_media`.
- **Visual Polish:** Keep hero CTA buttons balanced (e.g. Threatened Species uses the subtle frosted secondary button style, not an overpowering bright red button).
- **Workflow:** Always run `pnpm run typecheck` and `pnpm run build` before committing, pushing to `main`, and running `pnpm run deploy`.
