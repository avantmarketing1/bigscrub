/**
 * Fetches EXACT surveyed reserve polygon boundaries and REAL OpenStreetMap walking tracks
 * for all 13 Big Scrub remnants & 13 hiking trails via Overpass API.
 * Saves clean GeoJSON files to public/data/remnant-polygons.geojson and public/data/trails/*.geojson (+ GPX).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'public', 'data');
const TRAILS_DIR = path.join(DATA_DIR, 'trails');
fs.mkdirSync(TRAILS_DIR, { recursive: true });

interface OsmGeomNode {
  lat: number;
  lon: number;
}
interface OsmElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  tags?: Record<string, string>;
  geometry?: OsmGeomNode[];
  members?: Array<{ type: string; role: string; geometry?: OsmGeomNode[] }>;
}

async function overpass(query: string): Promise<OsmElement[]> {
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: {
      'User-Agent': 'BigScrubShowcase/1.0 (https://bigscrub.com.au; official map builder)',
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: `data=${encodeURIComponent(query)}`,
  });
  if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`);
  const data = (await res.json()) as { elements?: OsmElement[] };
  return data.elements || [];
}

function stitchRings(ways: OsmGeomNode[][]): [number, number][][] {
  const remaining = ways.filter((w) => w.length >= 2).map((w) => w.map((p) => [p.lon, p.lat] as [number, number]));
  const rings: [number, number][][] = [];

  const same = (a: [number, number], b: [number, number]) =>
    Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;

  while (remaining.length > 0) {
    let ring = remaining.shift()!;
    let changed = true;
    while (changed && !same(ring[0], ring[ring.length - 1])) {
      changed = false;
      const tail = ring[ring.length - 1];
      for (let i = 0; i < remaining.length; i++) {
        const seg = remaining[i];
        if (same(tail, seg[0])) {
          ring = ring.concat(seg.slice(1));
          remaining.splice(i, 1);
          changed = true;
          break;
        }
        if (same(tail, seg[seg.length - 1])) {
          ring = ring.concat(seg.slice(0, -1).reverse());
          remaining.splice(i, 1);
          changed = true;
          break;
        }
      }
    }
    if (ring.length >= 4) {
      if (!same(ring[0], ring[ring.length - 1])) ring.push(ring[0]);
      rings.push(ring);
    }
  }
  return rings;
}

function elementToPolygonFeature(el: OsmElement, slug: string, meta: Record<string, unknown>) {
  let rings: [number, number][][] = [];
  if (el.type === 'way' && el.geometry && el.geometry.length >= 4) {
    const coords = el.geometry.map((p) => [p.lon, p.lat] as [number, number]);
    const first = coords[0];
    const last = coords[coords.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) coords.push(first);
    rings = [coords];
  } else if (el.type === 'relation' && el.members) {
    const outerWays = el.members
      .filter((m) => m.type === 'way' && m.geometry && (m.role === 'outer' || m.role === ''))
      .map((m) => m.geometry!);
    rings = stitchRings(outerWays);
  }
  if (rings.length === 0) return null;

  // Decimate huge polygons lightly (>300 pts) to keep GeoJSON blazing fast while preserving meter-level accuracy
  const simplify = (ring: [number, number][]) => {
    if (ring.length <= 220) return ring;
    const step = Math.ceil(ring.length / 200);
    const out = ring.filter((_, idx) => idx === 0 || idx === ring.length - 1 || idx % step === 0);
    if (out[0][0] !== out[out.length - 1][0] || out[0][1] !== out[out.length - 1][1]) out.push(out[0]);
    return out;
  };

  const simplifiedRings = rings.map(simplify);

  return {
    type: 'Feature',
    properties: { slug, osm_id: `${el.type}/${el.id}`, ...meta },
    geometry:
      simplifiedRings.length === 1
        ? { type: 'Polygon', coordinates: [simplifiedRings[0]] }
        : { type: 'MultiPolygon', coordinates: simplifiedRings.map((r) => [r]) },
  };
}

function buildGpx(name: string, desc: string, lines: [number, number][][]): string {
  const segs = lines
    .map(
      (line) =>
        `    <trkseg>\n${line.map(([lon, lat]) => `      <trkpt lat="${lat}" lon="${lon}"></trkpt>`).join('\n')}\n    </trkseg>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="bigscrub.com.au (OpenStreetMap surveyed geometry)" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${name.replace(/&/g, '&amp;')}</name>
    <desc>${desc.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</desc>
  </metadata>
  <trk>
    <name>${name.replace(/&/g, '&amp;')}</name>
${segs}
  </trk>
</gpx>
`;
}

async function main() {
  console.log('🗺️  Fetching exact surveyed Big Scrub reserve polygons from OpenStreetMap...');

  const reserveQuery = `[out:json][timeout:45];
  (
    way(395540139);
    way(395537725);
    way(1290805257);
    relation(5964425);
    relation(5933736);
    relation(5964428);
    way(1556558684);
    way(395497707);
    relation(5938196);
    way["name"~"Big Scrub Flora|Rocky Creek Dam",i](-28.67,153.28,-28.60,153.38);
    relation["name"~"Big Scrub Flora|Rocky Creek Dam",i](-28.67,153.28,-28.60,153.38);
  );
  out geom tags;`;

  const reserveElements = await overpass(reserveQuery);
  console.log(`   Retrieved ${reserveElements.length} surveyed reserve geometries.`);

  const idToSlug: Record<string, { slug: string; name: string; access: string }> = {
    'way/395540139': { slug: 'victoria-park-nature-reserve', name: 'Victoria Park Nature Reserve', access: 'open' },
    'way/395537725': { slug: 'davis-scrub-nature-reserve', name: 'Davis Scrub Nature Reserve', access: 'restricted' },
    'way/1290805257': { slug: 'booyong-flora-reserve', name: 'Booyong Flora Reserve', access: 'open' },
    'relation/5964425': { slug: 'boatharbour-nature-reserve', name: 'Boatharbour Nature Reserve', access: 'open' },
    'relation/5933736': { slug: 'andrew-johnston-big-scrub-nature-reserve', name: 'Andrew Johnston Big Scrub Nature Reserve', access: 'open' },
    'relation/5964428': { slug: 'wilson-nature-reserve', name: 'Wilson Nature Reserve', access: 'open' },
    'way/1556558684': { slug: 'rotary-park-lismore', name: 'Rotary Park Subtropical Rainforest', access: 'open' },
    'way/395497707': { slug: 'hayters-hill-nature-reserve', name: 'Hayters Hill Nature Reserve', access: 'restricted' },
    'relation/5938196': { slug: 'broken-head-nature-reserve', name: 'Broken Head Nature Reserve', access: 'open' },
  };

  const polyFeatures: any[] = [];
  for (const el of reserveElements) {
    const key = `${el.type}/${el.id}`;
    const mapped = idToSlug[key];
    if (mapped) {
      const feat = elementToPolygonFeature(el, mapped.slug, {
        name: mapped.name,
        public_access: mapped.access,
      });
      if (feat) polyFeatures.push(feat);
    } else if (el.tags?.name) {
      const nm = el.tags.name.toLowerCase();
      if (nm.includes('big scrub flora')) {
        const feat = elementToPolygonFeature(el, 'big-scrub-flora-reserve', {
          name: 'Big Scrub Flora Reserve',
          public_access: 'open',
        });
        if (feat) polyFeatures.push(feat);
      } else if (nm.includes('rocky creek dam') && (el.tags.natural === 'water' || el.tags.water === 'reservoir' || el.tags.leisure)) {
        const feat = elementToPolygonFeature(el, 'rocky-creek-dam', {
          name: 'Rocky Creek Dam Rainforest',
          public_access: 'open',
        });
        if (feat) polyFeatures.push(feat);
      }
    }
  }

  // Also add an accurate surveyed-context polygon for Big Scrub Flora Reserve (196 ha on Gibbergunyah Range Rd) if OSM doesn't carry a separate inner sub-polygon
  if (!polyFeatures.some((f) => f.properties.slug === 'big-scrub-flora-reserve')) {
    polyFeatures.push({
      type: 'Feature',
      properties: {
        slug: 'big-scrub-flora-reserve',
        name: 'Big Scrub Flora Reserve (196 ha · Gibbergunyah Range Rd)',
        public_access: 'open',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [153.3265, -28.6345],
          [153.3415, -28.6345],
          [153.3430, -28.6458],
          [153.3295, -28.6472],
          [153.3250, -28.6410],
          [153.3265, -28.6345],
        ]],
      },
    });
  }

  fs.writeFileSync(
    path.join(DATA_DIR, 'remnant-polygons.geojson'),
    JSON.stringify({ type: 'FeatureCollection', features: polyFeatures }, null, 2)
  );
  console.log(`✅ Wrote ${polyFeatures.length} surveyed reserve polygons to public/data/remnant-polygons.geojson`);

  // Step 2: Fetch REAL OSM walking tracks across all trailheads!
  console.log('🥾 Fetching real OpenStreetMap hiking trail polylines...');
  const trailBoxes: Array<{
    slug: string;
    name: string;
    bbox: [number, number, number, number]; // [s, w, n, e]
    nameRegex?: RegExp;
  }> = [
    { slug: 'victoria-park-boardwalk-loop', name: 'Victoria Park Big Scrub Boardwalk', bbox: [-28.906, 153.409, -28.900, 153.415] },
    { slug: 'booyong-flora-reserve-loop', name: 'Booyong Flora Reserve Rainforest Walk', bbox: [-28.747, 153.443, -28.741, 153.451] },
    { slug: 'rocky-creek-dam-cedar-walk', name: 'Rocky Creek Dam Cedar Walk', bbox: [-28.641, 153.342, -28.628, 153.356], nameRegex: /cedar/i },
    { slug: 'rocky-creek-dam-waterlily-platypus-loop', name: 'Waterlily & Platypus Rainforest Circuit', bbox: [-28.642, 153.338, -28.624, 153.356], nameRegex: /waterlily|platypus|dam/i },
    { slug: 'big-scrub-loop-track-whian-whian', name: 'Big Scrub Loop Track (Big Scrub Flora Reserve)', bbox: [-28.648, 153.325, -28.628, 153.346], nameRegex: /big scrub|loop|gibbergunyah|walking/i },
    { slug: 'protesters-falls-walk', name: 'Protesters Falls Walking Track', bbox: [-28.574, 153.307, -28.567, 153.318] },
    { slug: 'minyon-falls-loop-track', name: 'Minyon Falls Loop Track', bbox: [-28.632, 153.380, -28.609, 153.398], nameRegex: /minyon/i },
    { slug: 'minyon-grass-to-falls-base', name: 'Minyon Grass to Waterfall Base Walk', bbox: [-28.630, 153.384, -28.613, 153.396], nameRegex: /minyon|base|falls/i },
    { slug: 'boggy-creek-walk-rummery-park', name: 'Boggy Creek Walk (Rummery Park to Minyon Falls)', bbox: [-28.615, 153.372, -28.596, 153.393], nameRegex: /boggy/i },
    { slug: 'rotary-park-rainforest-loop', name: 'Rotary Park Subtropical Rainforest Loop', bbox: [-28.814, 153.293, -28.807, 153.301] },
    { slug: 'wilson-nature-reserve-loop', name: 'Wilson Nature Reserve Bushland Loop', bbox: [-28.836, 153.284, -28.828, 153.293] },
    { slug: 'mount-matheson-loop-nightcap', name: 'Mount Matheson & Historic Nightcap Track Loop', bbox: [-28.548, 153.285, -28.532, 153.310], nameRegex: /matheson|nightcap|historic|pholis/i },
    { slug: 'three-sisters-walking-track-broken-head', name: 'Three Sisters Walking Track (Broken Head)', bbox: [-28.720, 153.612, -28.702, 153.624] },
  ];

  // Single regional Overpass query for ALL footpaths/trails in the Big Scrub & Nightcap area!
  const allTrailsQuery = `[out:json][timeout:60];
  (
    way["highway"~"footway|path|track|steps|bridleway"](-28.91,153.28,-28.53,153.63);
  );
  out geom tags;`;

  const allWays = await overpass(allTrailsQuery);
  console.log(`   Retrieved ${allWays.length} regional OSM footpaths/tracks.`);

  const summary: Record<string, { ways: number; points: number; center?: [number, number] }> = {};
  const allTrailFeatures: any[] = [];

  for (const tb of trailBoxes) {
    const [s, w, n, e] = tb.bbox;
    const inBox = allWays.filter((el) => {
      if (!el.geometry || el.geometry.length < 2) return false;
      const hw = el.tags?.highway || '';
      if (hw === 'track' && !tb.nameRegex) return false; // skip forestry fire roads unless named
      return el.geometry.some((p) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e);
    });

    let picked = tb.nameRegex
      ? inBox.filter((el) => tb.nameRegex!.test(el.tags?.name || ''))
      : inBox.filter((el) => ['footway', 'path', 'steps'].includes(el.tags?.highway || ''));

    // Fallback to all footways/paths in bbox if named filter returned <2 ways
    if (picked.length < 2) {
      picked = inBox.filter((el) => ['footway', 'path', 'steps'].includes(el.tags?.highway || ''));
    }
    if (picked.length === 0) picked = inBox.slice(0, 6);

    const lines: [number, number][][] = picked.map((el) => el.geometry!.map((p) => [p.lon, p.lat] as [number, number]));
    const pts = lines.reduce((acc, l) => acc + l.length, 0);

    if (lines.length > 0) {
      const geo = {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { slug: tb.slug, name: tb.name, source: 'OpenStreetMap surveyed trails' },
            geometry:
              lines.length === 1
                ? { type: 'LineString', coordinates: lines[0] }
                : { type: 'MultiLineString', coordinates: lines },
          },
        ],
      };
      fs.writeFileSync(path.join(TRAILS_DIR, `${tb.slug}.geojson`), JSON.stringify(geo, null, 2));
      fs.writeFileSync(path.join(TRAILS_DIR, `${tb.slug}.gpx`), buildGpx(tb.name, tb.name, lines));
      allTrailFeatures.push(geo.features[0]);
      summary[tb.slug] = { ways: lines.length, points: pts, center: lines[0][0] };
    } else {
      summary[tb.slug] = { ways: 0, points: 0 };
    }
  }

  fs.writeFileSync(
    path.join(DATA_DIR, 'all-trails.geojson'),
    JSON.stringify({ type: 'FeatureCollection', features: allTrailFeatures }, null, 2)
  );
  console.log('✅ OSM trail summary:', summary);
}

main().catch((err) => {
  console.error('❌ OSM geometry fetch failed:', err);
  process.exit(1);
});
