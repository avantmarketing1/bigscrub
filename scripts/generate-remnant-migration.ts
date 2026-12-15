/**
 * Generates migrations/0003_update_remnants_trails.sql to update all 13 verified remnants
 * and 13 hiking trails in local & remote Cloudflare D1 without re-running full media seed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REMNANTS } from '../src/data/remnants.ts';
import { TRAILS } from '../src/data/trails.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function sqlStr(v: string | null | undefined): string {
  if (v === null || v === undefined) return 'NULL';
  return `'${String(v).replace(/'/g, "''")}'`;
}

const lines: string[] = [
  '-- Migration 0003: Verified OSM/NPWS coordinates for all 13 Big Scrub remnants & 13 hiking trails',
  'PRAGMA foreign_keys = ON;',
  '',
];

for (const rem of REMNANTS) {
  lines.push(
    `INSERT INTO remnants (slug, name, suburb, lga, area_ha, public_access, lat, lng, managing_agency, summary, visitor_guide_md, facilities_json, best_seasons, hero_r2_key) VALUES (${sqlStr(rem.slug)}, ${sqlStr(rem.name)}, ${sqlStr(rem.suburb)}, ${sqlStr(rem.lga)}, ${rem.area_ha}, ${sqlStr(rem.public_access)}, ${rem.lat}, ${rem.lng}, ${sqlStr(rem.managing_agency)}, ${sqlStr(rem.summary)}, ${sqlStr(rem.visitor_guide_md)}, ${sqlStr(JSON.stringify(rem.facilities))}, ${sqlStr(rem.best_seasons)}, ${sqlStr(rem.hero_r2_key)}) ON CONFLICT(slug) DO UPDATE SET name=excluded.name, suburb=excluded.suburb, lga=excluded.lga, area_ha=excluded.area_ha, public_access=excluded.public_access, lat=excluded.lat, lng=excluded.lng, managing_agency=excluded.managing_agency, summary=excluded.summary, visitor_guide_md=excluded.visitor_guide_md, facilities_json=excluded.facilities_json, best_seasons=excluded.best_seasons;`
  );
  for (const spSlug of rem.featured_species_slugs) {
    lines.push(
      `INSERT OR IGNORE INTO remnant_species (remnant_id, species_id, abundance) SELECT r.id, s.id, 'common' FROM remnants r, species s WHERE r.slug = ${sqlStr(rem.slug)} AND s.slug = ${sqlStr(spSlug)};`
    );
  }
}

for (const tr of TRAILS) {
  lines.push(
    `INSERT INTO trails (remnant_id, slug, name, distance_km, duration_min, elevation_gain_m, grade, loop_type, accessible, dogs_allowed, trailhead_lat, trailhead_lng, geojson_path, gpx_path, description_md, highlights_json, current_alert_level, current_alert_text) VALUES ((SELECT id FROM remnants WHERE slug = ${sqlStr(tr.remnant_slug)}), ${sqlStr(tr.slug)}, ${sqlStr(tr.name)}, ${tr.distance_km}, ${tr.duration_min}, ${tr.elevation_gain_m}, ${sqlStr(tr.grade)}, ${sqlStr(tr.loop_type)}, ${tr.accessible ? 1 : 0}, ${tr.dogs_allowed ? 1 : 0}, ${tr.trailhead_lat}, ${tr.trailhead_lng}, ${sqlStr(tr.geojson_path)}, ${sqlStr(tr.gpx_path)}, ${sqlStr(tr.description_md)}, ${sqlStr(JSON.stringify(tr.highlights))}, ${sqlStr(tr.current_alert_level)}, ${sqlStr(tr.current_alert_text)}) ON CONFLICT(slug) DO UPDATE SET remnant_id=excluded.remnant_id, name=excluded.name, distance_km=excluded.distance_km, duration_min=excluded.duration_min, elevation_gain_m=excluded.elevation_gain_m, grade=excluded.grade, trailhead_lat=excluded.trailhead_lat, trailhead_lng=excluded.trailhead_lng, geojson_path=excluded.geojson_path, gpx_path=excluded.gpx_path, description_md=excluded.description_md, highlights_json=excluded.highlights_json;`
  );
}

const outPath = path.join(ROOT, 'migrations', '0003_update_remnants_trails.sql');
fs.writeFileSync(outPath, lines.join('\n') + '\n');
console.log(`✅ Wrote ${outPath} (${lines.length} lines)`);
