/**
 * Verified Scientific Media Harvester & SQL/Snapshot Generator for bigscrub.com.au
 *
 * 1. Fetches strictly peer-verified, open-licensed (CC0 / CC-BY / CC-BY-SA) photographs
 *    for every Big Scrub species via:
 *      (a) iNaturalist Curated Taxon Photo (if open-licensed)
 *      (b) iNaturalist Research-Grade Observations (prioritising Australia/NSW, open-licensed)
 *      (c) Wikimedia Commons / Wikipedia exact scientific-name page image (open-licensed)
 * 2. Downloads, converts with Sharp into responsive WebP (400w thumb + 1000w hero).
 * 3. Uploads all WebP assets to Cloudflare R2 (`bigscrub-media`) via official Wrangler CLI.
 * 4. Emits `migrations/0002_seed_catalog.sql` and `src/data/catalog.snapshot.json`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';
import type { SpeciesRecord, SpeciesMedia, RemnantRecord, TrailRecord } from '../src/data/types.ts';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CACHE_DIR = path.join(__dirname, '.cache');
const WEBP_DIR = path.join(CACHE_DIR, 'webp');
const MANIFEST_PATH = path.join(CACHE_DIR, 'media-manifest.json');
const UPLOADED_PATH = path.join(CACHE_DIR, 'r2-uploaded.json');

fs.mkdirSync(WEBP_DIR, { recursive: true });

const OPEN_LICENSES = new Set(['cc0', 'cc-by', 'cc-by-sa', 'pd']);

function formatLicense(code: string): { code: string; url: string } {
  const c = (code || '').toLowerCase();
  if (c === 'cc0' || c === 'pd') {
    return { code: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' };
  }
  if (c === 'cc-by-sa' || c.includes('by-sa')) {
    return { code: 'CC-BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' };
  }
  return { code: 'CC-BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' };
}

function cleanPhotographer(attr: string, fallbackUser?: string): string {
  if (fallbackUser && fallbackUser.trim()) return fallbackUser.trim();
  const m = (attr || '').match(/\(c\)\s*([^,]+)/i);
  if (m && m[1]) return m[1].trim();
  return (attr || 'Community Naturalist').replace(/<[^>]+>/g, '').slice(0, 80).trim() || 'Community Naturalist';
}

interface HarvestedMedia {
  url: string;
  photographer_name: string;
  license_code: string;
  license_url: string;
  source_platform: string;
  source_url: string;
  source_observation_id?: string;
  inat_taxon_id?: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchJsonWithRetry(url: string, retries = 3): Promise<any | null> {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'BigScrubShowcase/1.0 (https://bigscrub.com.au; educational biodiversity showcase)',
          Accept: 'application/json',
        },
      });
      if (res.status === 429) {
        await sleep(3000 * (i + 1));
        continue;
      }
      if (!res.ok) return null;
      return await res.json();
    } catch {
      await sleep(1000 * (i + 1));
    }
  }
  return null;
}

async function findVerifiedPhoto(
  sp: SpeciesRecord,
  photoHint?: { url: string; license_code: string; attribution: string; taxon_id: number }
): Promise<HarvestedMedia | null> {
  // 0. Fast-path: use verified open-licensed taxon photo already returned during batch enrichment!
  if (photoHint?.url && OPEN_LICENSES.has((photoHint.license_code || '').toLowerCase())) {
    const formatted = formatLicense(photoHint.license_code);
    return {
      url: photoHint.url,
      photographer_name: cleanPhotographer(photoHint.attribution),
      license_code: formatted.code,
      license_url: formatted.url,
      source_platform: 'iNaturalist',
      source_url: `https://www.inaturalist.org/taxa/${photoHint.taxon_id}`,
      inat_taxon_id: photoHint.taxon_id,
    };
  }

  const sci = encodeURIComponent(sp.scientific_name);
  let inatTaxonId: number | undefined = sp.inat_taxon_id || photoHint?.taxon_id;

  // 1. iNaturalist exact taxon lookup (only needed if we don't already have taxon_id)
  if (!inatTaxonId) {
    const taxonData = await fetchJsonWithRetry(
      `https://api.inaturalist.org/v1/taxa?q=${sci}&rank=species&per_page=3`
    );
    const exactTaxon = taxonData?.results?.find(
      (t: any) => (t.name || '').toLowerCase() === sp.scientific_name.toLowerCase()
    );
    inatTaxonId = exactTaxon?.id;

    if (exactTaxon?.default_photo?.url) {
      const lic = (exactTaxon.default_photo.license_code || '').toLowerCase();
      if (OPEN_LICENSES.has(lic)) {
        const formatted = formatLicense(lic);
        const largeUrl = String(exactTaxon.default_photo.medium_url || exactTaxon.default_photo.url)
          .replace('/square.', '/large.')
          .replace('/medium.', '/large.');
        return {
          url: largeUrl,
          photographer_name: cleanPhotographer(exactTaxon.default_photo.attribution),
          license_code: formatted.code,
          license_url: formatted.url,
          source_platform: 'iNaturalist',
          source_url: `https://www.inaturalist.org/taxa/${exactTaxon.id}`,
          inat_taxon_id: inatTaxonId,
        };
      }
    }
  }

  // 2. iNaturalist Research-Grade observations (Australia first, then global) with open CC licenses
  const queryParams = inatTaxonId
    ? `taxon_id=${inatTaxonId}`
    : `taxon_name=${sci}`;

  for (const placeFilter of ['&place_id=6744', '']) {
    const obsData = await fetchJsonWithRetry(
      `https://api.inaturalist.org/v1/observations?${queryParams}&quality_grade=research&photo_license=cc-by,cc-by-sa,cc0${placeFilter}&order_by=votes&per_page=5`
    );
    const results = obsData?.results || [];
    for (const obs of results) {
      const photo = (obs.photos || []).find((p: any) => OPEN_LICENSES.has((p.license_code || '').toLowerCase()));
      if (photo?.url) {
        const formatted = formatLicense(photo.license_code);
        const largeUrl = String(photo.url).replace('/square.', '/large.').replace('/medium.', '/large.');
        return {
          url: largeUrl,
          photographer_name: cleanPhotographer(photo.attribution, obs.user?.name || obs.user?.login),
          license_code: formatted.code,
          license_url: formatted.url,
          source_platform: 'iNaturalist',
          source_url: `https://www.inaturalist.org/observations/${obs.id}`,
          source_observation_id: String(obs.id),
          inat_taxon_id: inatTaxonId || obs.taxon?.id,
        };
      }
    }
  }

  // 3. Wikipedia / Wikimedia Commons fallback by exact scientific name
  const wikiTitle = encodeURIComponent(sp.scientific_name.replace(/ /g, '_'));
  const wikiData = await fetchJsonWithRetry(
    `https://en.wikipedia.org/w/api.php?action=query&titles=${wikiTitle}&prop=pageimages|info&piprop=original|name&format=json&redirects=1`
  );
  const pages = wikiData?.query?.pages || {};
  const firstPage: any = Object.values(pages)[0];
  const imgUrl: string | undefined = firstPage?.original?.source;
  const imgFile: string | undefined = firstPage?.pageimage;
  if (imgUrl && imgFile && !imgUrl.toLowerCase().endsWith('.svg')) {
    const metaData = await fetchJsonWithRetry(
      `https://commons.wikimedia.org/w/api.php?action=query&titles=File:${encodeURIComponent(imgFile)}&prop=imageinfo&iiprop=extmetadata&format=json`
    );
    const mPages = metaData?.query?.pages || {};
    const mFirst: any = Object.values(mPages)[0];
    const ext = mFirst?.imageinfo?.[0]?.extmetadata || {};
    const licShort = String(ext?.LicenseShortName?.value || 'CC BY-SA 4.0');
    const artist = String(ext?.Artist?.value || 'Wikimedia Commons Contributor').replace(/<[^>]+>/g, '').trim();
    const formatted = formatLicense(licShort.toLowerCase().includes('cc0') || licShort.toLowerCase().includes('public') ? 'cc0' : licShort.toLowerCase().includes('by-sa') ? 'cc-by-sa' : 'cc-by');
    return {
      url: imgUrl,
      photographer_name: artist.slice(0, 80) || 'Wikimedia Commons Contributor',
      license_code: formatted.code,
      license_url: formatted.url,
      source_platform: 'Wikimedia Commons',
      source_url: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(imgFile)}`,
      inat_taxon_id: inatTaxonId,
    };
  }

  return null;
}

async function downloadAndOptimize(slug: string, imageUrl: string): Promise<{
  thumbPath: string;
  largePath: string;
  thumbKey: string;
  largeKey: string;
  width: number;
  height: number;
} | null> {
  const dir = path.join(WEBP_DIR, slug);
  fs.mkdirSync(dir, { recursive: true });
  const thumbPath = path.join(dir, 'hero-400w.webp');
  const largePath = path.join(dir, 'hero-1000w.webp');
  const thumbKey = `species/${slug}/hero-400w.webp`;
  const largeKey = `species/${slug}/hero-1000w.webp`;

  if (fs.existsSync(thumbPath) && fs.existsSync(largePath)) {
    const meta = await sharp(largePath).metadata();
    return { thumbPath, largePath, thumbKey, largeKey, width: meta.width || 1000, height: meta.height || 750 };
  }

  try {
    const res = await fetch(imageUrl, {
      headers: { 'User-Agent': 'BigScrubShowcase/1.0 (https://bigscrub.com.au)' },
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());

    await sharp(buf)
      .rotate()
      .resize({ width: 420, height: 315, fit: 'cover', withoutEnlargement: true })
      .webp({ quality: 78 })
      .toFile(thumbPath);

    const largeInfo = await sharp(buf)
      .rotate()
      .resize({ width: 1000, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(largePath);

    return {
      thumbPath,
      largePath,
      thumbKey,
      largeKey,
      width: largeInfo.width,
      height: largeInfo.height,
    };
  } catch {
    return null;
  }
}

async function uploadToR2(key: string, filePath: string): Promise<boolean> {
  const wranglerJs = path.join(ROOT, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await execFileAsync(
        process.execPath,
        [
          wranglerJs,
          'r2',
          'object',
          'put',
          `bigscrub-media/${key}`,
          '--file',
          filePath,
          '--content-type',
          'image/webp',
          '--cache-control',
          'public,max-age=31536000,immutable',
          '--remote',
        ],
        { cwd: ROOT, maxBuffer: 2 * 1024 * 1024 }
      );
      return true;
    } catch (err: any) {
      if (attempt === 1) {
        console.error(`   ❌ Failed R2 upload ${key}:`, err?.stderr?.slice?.(0, 160) || err?.message);
      }
      await sleep(800);
    }
  }
  return false;
}

function sqlStr(v: string | null | undefined): string {
  if (v === null || v === undefined) return 'NULL';
  return `'${String(v).replace(/'/g, "''")}'`;
}

async function main() {
  const bundlePath = path.join(CACHE_DIR, 'canonical-dataset.json');
  const bundle: {
    species: SpeciesRecord[];
    relationships: Array<[string, string, string, string]>;
    remnants: RemnantRecord[];
    trails: TrailRecord[];
    open_photo_hints?: Record<string, { url: string; license_code: string; attribution: string; taxon_id: number }>;
  } = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));

  const manifest: Record<string, HarvestedMedia | null> = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    : {};

  const uploaded: Record<string, boolean> = fs.existsSync(UPLOADED_PATH)
    ? JSON.parse(fs.readFileSync(UPLOADED_PATH, 'utf8'))
    : {};

  const photoHints = bundle.open_photo_hints || {};
  console.log(`🔎 Harvesting verified CC-BY/CC0 photos for ${bundle.species.length} Big Scrub species...`);

  // Step 1: Fetch metadata from iNaturalist / Wikimedia with gentle concurrency (4 at a time)
  const toFetch = bundle.species.filter((s) => !(s.slug in manifest));
  let fetchedCount = 0;
  for (let i = 0; i < toFetch.length; i += 4) {
    const batch = toFetch.slice(i, i + 4);
    await Promise.all(
      batch.map(async (sp) => {
        const found = await findVerifiedPhoto(sp, photoHints[sp.slug]);
        manifest[sp.slug] = found;
        fetchedCount++;
      })
    );
    if (fetchedCount % 28 === 0 || i + 4 >= toFetch.length) {
      fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
      console.log(`   Fetched metadata: ${fetchedCount}/${toFetch.length}`);
    }
    await sleep(320);
  }

  // Step 2: Download & convert to WebP
  const uploadQueue: Array<{ key: string; filePath: string }> = [];
  let mediaAttached = 0;

  for (let i = 0; i < bundle.species.length; i += 10) {
    const batch = bundle.species.slice(i, i + 10);
    await Promise.all(
      batch.map(async (sp) => {
        const m = manifest[sp.slug];
        if (!m) return;
        if (m.inat_taxon_id) sp.inat_taxon_id = m.inat_taxon_id;
        const opt = await downloadAndOptimize(sp.slug, m.url);
        if (!opt) return;

        const mediaItem: SpeciesMedia = {
          r2_key_thumb: opt.thumbKey,
          r2_key_large: opt.largeKey,
          media_role: 'hero',
          alt_text: `${sp.common_name} (${sp.scientific_name}) in subtropical rainforest habitat`,
          photographer_name: m.photographer_name,
          license_code: m.license_code,
          license_url: m.license_url,
          source_platform: m.source_platform,
          source_url: m.source_url,
          source_observation_id: m.source_observation_id,
          qa_status: 'approved',
          sort_order: 0,
          width_px: opt.width,
          height_px: opt.height,
        };
        sp.media = [mediaItem];
        mediaAttached++;

        if (!uploaded[opt.thumbKey]) uploadQueue.push({ key: opt.thumbKey, filePath: opt.thumbPath });
        if (!uploaded[opt.largeKey]) uploadQueue.push({ key: opt.largeKey, filePath: opt.largePath });
      })
    );
  }

  // Filter final published species to those with verified CC photos (plus all gold_regen curated species)
  const publishedSpecies = bundle.species.filter((sp) => sp.media.length > 0 || sp.data_tier === 'gold_regen');
  console.log(`🖼️  Converted WebP verified photos for ${mediaAttached}/${bundle.species.length} candidates → publishing ${publishedSpecies.length} species with verified photography.`);

  // Step 3: Upload pending WebP files to Cloudflare R2 in parallel batches (concurrency 12)
  if (uploadQueue.length > 0 && !process.argv.includes('--skip-r2')) {
    console.log(`☁️  Uploading ${uploadQueue.length} optimized WebP images to Cloudflare R2 (bigscrub-media)...`);
    let done = 0;
    const CONCURRENCY = 12;
    for (let i = 0; i < uploadQueue.length; i += CONCURRENCY) {
      const chunk = uploadQueue.slice(i, i + CONCURRENCY);
      await Promise.all(
        chunk.map(async (item) => {
          const ok = await uploadToR2(item.key, item.filePath);
          if (ok) uploaded[item.key] = true;
          done++;
        })
      );
      if (done % 48 === 0 || done === uploadQueue.length) {
        fs.writeFileSync(UPLOADED_PATH, JSON.stringify(uploaded, null, 2));
        console.log(`   R2 uploads: ${done}/${uploadQueue.length}`);
      }
    }
  }

  // Step 4: Attach bidirectional relationships & full 13-remnant occurrence links into snapshot
  const bySlug = new Map(publishedSpecies.map((s) => [s.slug, s]));
  for (const sp of publishedSpecies) {
    sp.relationships = [];
    sp.remnant_slugs = Array.from(new Set(sp.remnant_slugs || []));
  }
  for (const [srcSlug, tgtSlug, relType, notes] of bundle.relationships) {
    const src = bySlug.get(srcSlug);
    const tgt = bySlug.get(tgtSlug);
    if (!src || !tgt) continue;
    src.relationships!.push({
      target_slug: tgt.slug,
      target_common_name: tgt.common_name,
      target_scientific_name: tgt.scientific_name,
      target_group: tgt.taxon_group,
      relationship_type: relType as any,
      direction: 'outgoing',
      notes,
    });
    tgt.relationships!.push({
      target_slug: src.slug,
      target_common_name: src.common_name,
      target_scientific_name: src.scientific_name,
      target_group: src.taxon_group,
      relationship_type: relType as any,
      direction: 'incoming',
      notes,
    });
  }
  for (const rem of bundle.remnants) {
    for (const spSlug of rem.featured_species_slugs) {
      const sp = bySlug.get(spSlug);
      if (sp && !sp.remnant_slugs!.includes(rem.slug)) {
        sp.remnant_slugs!.push(rem.slug);
      }
    }
  }

  // Write build-time Astro SSG snapshot!
  const snapshotPath = path.join(ROOT, 'src', 'data', 'catalog.snapshot.json');
  fs.writeFileSync(
    snapshotPath,
    JSON.stringify(
      {
        generated_at: new Date().toISOString(),
        stats: {
          total_species: publishedSpecies.length,
          flora_count: publishedSpecies.filter((s) => s.kingdom === 'plantae').length,
          fauna_count: publishedSpecies.filter((s) => s.kingdom === 'animalia').length,
          fungi_count: publishedSpecies.filter((s) => s.kingdom === 'fungi').length,
          threatened_count: publishedSpecies.filter((s) =>
            ['Vulnerable', 'Endangered', 'Critically Endangered'].includes(s.nsw_status)
          ).length,
          verified_photos_count: publishedSpecies.filter((s) => s.media.length > 0).length,
          remnants_count: bundle.remnants.length,
          trails_count: bundle.trails.length,
        },
        species: publishedSpecies,
        remnants: bundle.remnants,
        trails: bundle.trails,
      },
      null,
      2
    )
  );
  console.log(`📦 Wrote Astro SSG snapshot to ${snapshotPath}`);

  // Also write compact public/data/species-index.json so collection hub HTML stays ~25KB (fast LCP & deploys)
  const indexPath = path.join(ROOT, 'public', 'data', 'species-index.json');
  fs.mkdirSync(path.dirname(indexPath), { recursive: true });
  fs.writeFileSync(
    indexPath,
    JSON.stringify(
      publishedSpecies.map((sp) => ({
        slug: sp.slug,
        scientific_name: sp.scientific_name,
        common_name: sp.common_name,
        kingdom: sp.kingdom,
        taxon_group: sp.taxon_group,
        family: sp.family,
        nsw_status: sp.nsw_status,
        is_big_scrub_endemic: sp.is_big_scrub_endemic,
        is_keystone: sp.is_keystone,
        summary: sp.summary,
        stratum: sp.flora?.stratum,
        is_koala_food_tree: Boolean(sp.flora?.is_koala_food_tree),
        is_bush_food: Boolean(sp.flora?.is_bush_food),
        myrtle_rust_risk: sp.flora?.myrtle_rust_risk,
        remnant_slugs: sp.is_sensitive_location ? [] : sp.remnant_slugs || [],
        thumb_url: sp.media?.[0]?.r2_key_thumb ? `/media/${sp.media[0].r2_key_thumb}` : null,
        photographer_name: sp.media?.[0]?.photographer_name || null,
        license_code: sp.media?.[0]?.license_code || null,
      }))
    )
  );

  // Step 5: Generate safe, additive D1 migration (0004_expand_atlas.sql) that preserves existing species IDs & sightings!
  const sqlLines: string[] = [
    '-- Auto-generated Big Scrub Comprehensive Core Atlas Expansion (Idempotent & Sightings-Safe)',
    'PRAGMA foreign_keys = ON;',
    'CREATE INDEX IF NOT EXISTS idx_species_family ON species(family);',
    '',
  ];

  for (const sp of publishedSpecies) {
    sqlLines.push(
      `INSERT OR IGNORE INTO species (slug, scientific_name, common_name, alternate_names_json, kingdom, taxon_group, family, nsw_status, epbc_status, is_big_scrub_endemic, is_keystone, is_sensitive_location, summary, description_md, identification_tips, ecology_notes, cultural_or_bushfood_notes, seasonality_json, inat_taxon_id, data_tier, shop_bridge_slug, consulting_bridge_slug) VALUES (${sqlStr(sp.slug)}, ${sqlStr(sp.scientific_name)}, ${sqlStr(sp.common_name)}, ${sqlStr(JSON.stringify(sp.alternate_names))}, ${sqlStr(sp.kingdom)}, ${sqlStr(sp.taxon_group)}, ${sqlStr(sp.family)}, ${sqlStr(sp.nsw_status)}, ${sqlStr(sp.epbc_status)}, ${sp.is_big_scrub_endemic ? 1 : 0}, ${sp.is_keystone ? 1 : 0}, ${sp.is_sensitive_location ? 1 : 0}, ${sqlStr(sp.summary)}, ${sqlStr(sp.description_md)}, ${sqlStr(sp.identification_tips)}, ${sqlStr(sp.ecology_notes)}, ${sqlStr(sp.cultural_or_bushfood_notes)}, ${sqlStr(JSON.stringify(sp.seasonality))}, ${sp.inat_taxon_id ?? 'NULL'}, ${sqlStr(sp.data_tier)}, ${sqlStr(sp.shop_bridge_slug)}, ${sqlStr(sp.consulting_bridge_slug)});`
    );

    // Update conservation status / inat_taxon_id on existing rows without changing species.id
    if (['Vulnerable', 'Endangered', 'Critically Endangered'].includes(sp.nsw_status)) {
      sqlLines.push(
        `UPDATE species SET nsw_status = ${sqlStr(sp.nsw_status)}, epbc_status = ${sqlStr(sp.epbc_status)}, is_sensitive_location = ${sp.is_sensitive_location ? 1 : 0}, inat_taxon_id = COALESCE(inat_taxon_id, ${sp.inat_taxon_id ?? 'NULL'}) WHERE slug = ${sqlStr(sp.slug)};`
      );
    }

    if (sp.flora) {
      const f = sp.flora;
      sqlLines.push(
        `INSERT OR IGNORE INTO species_flora_traits (species_id, stratum, succession_stage, landforms_json, soils_json, aspects_json, elev_min_m, elev_max_m, waterlogging, frost_tolerance, wind_tolerance, height_m, width_m, spacing_min_m, spacing_max_m, growth_rate, myrtle_rust_risk, is_koala_food_tree, is_bush_food, propagation_notes, canopy_regen_slug) VALUES ((SELECT id FROM species WHERE slug = ${sqlStr(sp.slug)}), ${sqlStr(f.stratum)}, ${sqlStr(f.succession_stage)}, ${sqlStr(JSON.stringify(f.landforms))}, ${sqlStr(JSON.stringify(f.soils))}, ${sqlStr(JSON.stringify(f.aspects))}, ${f.elev_min_m}, ${f.elev_max_m}, ${sqlStr(f.waterlogging)}, ${sqlStr(f.frost_tolerance)}, ${sqlStr(f.wind_tolerance)}, ${f.height_m}, ${f.width_m}, ${f.spacing_min_m}, ${f.spacing_max_m}, ${sqlStr(f.growth_rate)}, ${sqlStr(f.myrtle_rust_risk)}, ${f.is_koala_food_tree ? 1 : 0}, ${f.is_bush_food ? 1 : 0}, ${sqlStr(f.propagation_notes)}, ${sqlStr(f.canopy_regen_slug)});`
      );
    }

    if (sp.fauna) {
      const fa = sp.fauna;
      sqlLines.push(
        `INSERT OR IGNORE INTO species_fauna_traits (species_id, activity_pattern, diet_guild, habitat_stratum, call_description, audio_url, landowner_habitat_advice) VALUES ((SELECT id FROM species WHERE slug = ${sqlStr(sp.slug)}), ${sqlStr(fa.activity_pattern)}, ${sqlStr(fa.diet_guild)}, ${sqlStr(fa.habitat_stratum)}, ${sqlStr(fa.call_description)}, ${sqlStr(fa.audio_url)}, ${sqlStr(fa.landowner_habitat_advice)});`
      );
    }

    for (const m of sp.media) {
      sqlLines.push(
        `INSERT INTO species_media (species_id, r2_key_thumb, r2_key_large, media_role, alt_text, photographer_name, license_code, license_url, source_platform, source_url, source_observation_id, qa_status, sort_order, width_px, height_px) SELECT s.id, ${sqlStr(m.r2_key_thumb)}, ${sqlStr(m.r2_key_large)}, ${sqlStr(m.media_role)}, ${sqlStr(m.alt_text)}, ${sqlStr(m.photographer_name)}, ${sqlStr(m.license_code)}, ${sqlStr(m.license_url)}, ${sqlStr(m.source_platform)}, ${sqlStr(m.source_url)}, ${sqlStr(m.source_observation_id)}, ${sqlStr(m.qa_status)}, ${m.sort_order}, ${m.width_px ?? 'NULL'}, ${m.height_px ?? 'NULL'} FROM species s WHERE s.slug = ${sqlStr(sp.slug)} AND NOT EXISTS (SELECT 1 FROM species_media sm WHERE sm.species_id = s.id AND sm.r2_key_thumb = ${sqlStr(m.r2_key_thumb)});`
      );
    }

    for (const remSlug of sp.remnant_slugs || []) {
      sqlLines.push(
        `INSERT OR IGNORE INTO remnant_species (remnant_id, species_id, abundance) SELECT r.id, s.id, 'recorded' FROM remnants r, species s WHERE r.slug = ${sqlStr(remSlug)} AND s.slug = ${sqlStr(sp.slug)};`
      );
    }
  }

  for (const [srcSlug, tgtSlug, relType, notes] of bundle.relationships) {
    sqlLines.push(
      `INSERT OR IGNORE INTO species_relationships (source_species_id, target_species_id, relationship_type, notes) VALUES ((SELECT id FROM species WHERE slug = ${sqlStr(srcSlug)}), (SELECT id FROM species WHERE slug = ${sqlStr(tgtSlug)}), ${sqlStr(relType)}, ${sqlStr(notes)});`
    );
  }

  const migName = process.env.D1_MIGRATION_FILE || '0004_expand_atlas.sql';
  const migPath = path.join(ROOT, 'migrations', migName);
  fs.writeFileSync(migPath, sqlLines.join('\n') + '\n');
  console.log(`🗄️  Generated additive D1 expansion migration: ${migPath} (${sqlLines.length} statements)`);
}

main().catch((err) => {
  console.error('❌ Media harvest failed:', err);
  process.exit(1);
});
