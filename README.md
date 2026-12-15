# The Big Scrub Rainforest Showcase (`https://bigscrub.com.au`)

A comprehensive, zero-cost-to-host public showcase of **The Big Scrub Rainforest** in North-East NSW—covering its volcanic & Bundjalung history, ecological importance, interactive remnant & historic maps, visitor guides, offline-ready hiking trails (with GPX/GeoJSON downloads), bush regeneration advice, interactive species matcher, community field sightings, and a peer-verified database of native flora, fauna, and rainforest fungi.

Built and maintained by **Field to Forest Farm** (Koonorigan, Northern Rivers NSW) as an authoritative conservation resource and organic acquisition bridge to **Canopy** (`fieldtoforestfarm.com.au/apps` & `/rainforest/app`), **Environmental Consulting** (`VMP`, `KPoM`, `OSSM`, `SEE`, `SECP`), and the **Field to Forest Farm Shop**.

## Architecture (\$0/Month Cloudflare Free Tier)
- **Static-First Frontend (`Astro 5` + `Tailwind CSS 4` + `React` islands + `Leaflet`)** deployed via **Cloudflare Workers Static Assets** (`run_worker_first` restricted to `/api/*`, `/go/*`, `/admin/*`, `/media/*`, `/sitemap*.xml` so 99%+ of static pageviews consume **0 Worker invocations and 0 D1 reads**).
- **Cloudflare D1 SQL Database (`bigscrub-db`)**: Normalized schema for `species`, `species_flora_traits`, `species_fauna_traits`, `species_media`, `species_relationships` (food web), `remnants`, `trails`, `remnant_species`, `sightings`, `leads`, `funnel_clicks`, and a real-time **SQLite FTS5** search index.
- **Cloudflare R2 (`bigscrub-media`)**: Stores Sharp-optimized responsive WebP (`400w` & `1000w`) peer-verified CC-BY / CC-BY-SA / CC0 biological photographs, streamed via `/media/*` with immutable Cloudflare Edge Caching (**\$0 egress**).
- **Offline PWA Support**: Lightweight Service Worker (`public/sw.js`) caches trail guides, GeoJSON maps, and visited species pages for zero-reception rainforest walks.

## Key Commands

```bash
# 1. Build canonical dataset (merges rainforest-regen 118 flora + Big Scrub endemics, fauna, fungi & GeoJSON/GPX)
pnpm run data:seed

# 2. Harvest verified CC-BY/CC0 photos (iNaturalist Research-Grade & Wikimedia Commons) -> WebP -> R2 + D1 SQL seed
pnpm run data:media

# 3. Apply D1 migrations locally & remotely
pnpm run db:migrate:local
pnpm run db:migrate:remote

# 4. Typecheck, build Astro static output, and preview with local Cloudflare Worker
pnpm run typecheck
pnpm run build
pnpm run dev:worker

# 5. Deploy to https://bigscrub.com.au
pnpm run deploy
```

## Lead Sync & Optional Production Secrets
- **Automatic Field to Forest Funnel Sync:** Configured via Cloudflare Service Binding (`FTF_SITE` → `fieldtoforest-site`) calling `/api/funnel/subscribe` privately over Cloudflare's internal RPC—no public webhook secrets required.
- `ADMIN_PASSWORD` *(optional, via `wrangler secret put`)* — Protects `/api/admin/*` (sighting moderation, trail alerts, attribution stats).
- `TURNSTILE_SECRET_KEY` *(optional, via `wrangler secret put`)* — Enables Cloudflare Turnstile server-side validation on `/api/sightings` and `/api/leads`.
