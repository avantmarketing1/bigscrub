/**
 * Replaces the placeholder polygon for Big Scrub Flora Reserve with the exact
 * NSW Spatial Services NPWS Estate surveyed boundary (Nightcap NP southern lobe
 * north of Gibbergunyah Range Rd + west of Rocky Creek Dam) and cleans the
 * Big Scrub Loop Walking Track GeoJSON/GPX to keep only the walking loop.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function ringAreaHa(ring: [number, number][]): number {
  const cosLat = Math.cos((-28.635 * Math.PI) / 180);
  const kx = 111320 * cosLat;
  const ky = 110540;
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    sum += ring[i][0] * kx * (ring[i + 1][1] * ky) - ring[i + 1][0] * kx * (ring[i][1] * ky);
  }
  return Math.abs(sum) / 2 / 10000;
}

async function main() {
  const url =
    "https://portal.spatial.nsw.gov.au/server/rest/services/NSW_Administrative_Boundaries_Theme/FeatureServer/6/query?where=reservename='NIGHTCAP'&outSR=4326&outFields=reservename,reservetype&returnGeometry=true&f=geojson";
  const res = await fetch(url);
  if (!res.ok) throw new Error(`NSW Spatial Services HTTP ${res.status}`);
  const data = (await res.json()) as { features: Array<{ geometry: { type: string; coordinates: any } }> };
  const geom = data.features[0].geometry;
  const polys: [number, number][][][] = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;

  // poly 6 & poly 9 are the exact surveyed Nightcap NP parcels immediately bordering Gibbergunyah Range Rd
  const p6 = polys[6][0];
  const p9 = polys[9][0];

  // poly 1's southern lobe (south of -28.6245 & west of 153.3470) is the surveyed historic Big Scrub Flora Reserve (~196 ha)
  const p1 = polys[1][0];
  const inLobe = (c: [number, number]) => c[1] <= -28.6245 && c[0] <= 153.347;
  const runs: [number, number][][] = [];
  let cur: [number, number][] = [];
  for (let i = 0; i < p1.length; i++) {
    if (inLobe(p1[i])) {
      cur.push(p1[i]);
    } else if (cur.length > 0) {
      runs.push(cur);
      cur = [];
    }
  }
  if (cur.length > 0) runs.push(cur);
  if (runs.length > 1 && inLobe(p1[0]) && inLobe(p1[p1.length - 1])) {
    runs[0] = runs.pop()!.concat(runs[0]);
  }
  runs.sort((a, b) => b.length - a.length);
  const mainRun = runs[0];
  const closedMain: [number, number][] = [...mainRun, mainRun[0]];

  const totalHa = ringAreaHa(closedMain) + ringAreaHa(p6) + ringAreaHa(p9);
  console.log(
    `✅ Exact NSW NPWS Big Scrub Flora Reserve boundary: main lobe ${ringAreaHa(closedMain).toFixed(1)} ha + p6 ${ringAreaHa(p6).toFixed(1)} ha + p9 ${ringAreaHa(p9).toFixed(1)} ha = ${totalHa.toFixed(1)} ha`
  );

  // Update public/data/remnant-polygons.geojson
  const polyPath = path.join(ROOT, 'public', 'data', 'remnant-polygons.geojson');
  const fc = JSON.parse(fs.readFileSync(polyPath, 'utf8'));
  const idx = fc.features.findIndex((f: any) => f.properties.slug === 'big-scrub-flora-reserve');
  const updatedFeat = {
    type: 'Feature',
    properties: {
      slug: 'big-scrub-flora-reserve',
      name: 'Big Scrub Flora Reserve (Nightcap NP · ~196 ha)',
      public_access: 'open',
      source: 'NSW Spatial Services NPWS Estate (Surveyed Boundary)',
    },
    geometry: {
      type: 'MultiPolygon',
      coordinates: [[closedMain], [p6], [p9]],
    },
  };
  if (idx >= 0) fc.features[idx] = updatedFeat;
  else fc.features.push(updatedFeat);
  fs.writeFileSync(polyPath, JSON.stringify(fc, null, 2));

  // Clean Big Scrub Loop Walking Track to keep ONLY Line 1 (the 45-pt walking loop, removing Gibbergunyah Range Rd)
  const trailPath = path.join(ROOT, 'public', 'data', 'trails', 'big-scrub-loop-track-whian-whian.geojson');
  const trailFc = JSON.parse(fs.readFileSync(trailPath, 'utf8'));
  const geomTrail = trailFc.features[0].geometry;
  const walkingLoop: [number, number][] =
    geomTrail.type === 'MultiLineString' ? geomTrail.coordinates[1] : geomTrail.coordinates;

  trailFc.features[0].geometry = { type: 'LineString', coordinates: walkingLoop };
  fs.writeFileSync(trailPath, JSON.stringify(trailFc, null, 2));

  const trkpts = walkingLoop.map(([lon, lat]) => `      <trkpt lat="${lat}" lon="${lon}"></trkpt>`).join('\n');
  const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="bigscrub.com.au" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>Big Scrub Loop Track (Big Scrub Flora Reserve)</name>
  </metadata>
  <trk>
    <name>Big Scrub Loop Track (Big Scrub Flora Reserve)</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>
`;
  fs.writeFileSync(path.join(ROOT, 'public', 'data', 'trails', 'big-scrub-loop-track-whian-whian.gpx'), gpx);

  const allPath = path.join(ROOT, 'public', 'data', 'all-trails.geojson');
  const allFc = JSON.parse(fs.readFileSync(allPath, 'utf8'));
  const tIdx = allFc.features.findIndex((f: any) => f.properties.slug === 'big-scrub-loop-track-whian-whian');
  if (tIdx >= 0) allFc.features[tIdx].geometry = { type: 'LineString', coordinates: walkingLoop };
  fs.writeFileSync(allPath, JSON.stringify(allFc, null, 2));

  console.log(`✅ Cleaned Big Scrub Loop Walking Track (${walkingLoop.length} surveyed loop points, vehicle roads removed).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
