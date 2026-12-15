/**
 * Fetches verified native Big Scrub flora, fauna & macrofungi across all 13 remnants
 * via iNaturalist Research-Grade API (which syncs directly with Atlas of Living Australia / NSW BioNet).
 *
 * Outputs:
 *   scripts/.cache/atlas-enriched.json  (species records + exact remnant occurrence map + verified CC photo hints)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REMNANTS } from '../src/data/remnants.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(__dirname, '.cache');
fs.mkdirSync(CACHE_DIR, { recursive: true });
const OUT_PATH = path.join(CACHE_DIR, 'atlas-enriched.json');

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const REMNANT_RADIUS_KM: Record<string, number> = {
  'victoria-park-nature-reserve': 2.5,
  'booyong-flora-reserve': 2.5,
  'davis-scrub-nature-reserve': 2.5,
  'rotary-park-lismore': 2.2,
  'andrew-johnston-big-scrub': 2.5,
  'boatharbour-nature-reserve': 2.2,
  'wilson-nature-reserve': 2.2,
  'hayters-hill-nature-reserve': 2.2,
  'broken-head-nature-reserve': 1.8, // tight coastal littoral rainforest footprint
  'big-scrub-flora-reserve': 3.5,
  'rocky-creek-dam': 3.5,
  'minyon-falls-nightcap': 4.5,
  'protesters-falls-terania': 4.0,
};

// Exclude marine/pelagic/shorebird/cetacean families & known introduced weed genera
const EXCLUDED_FAMILIES = new Set([
  'Laridae', 'Sulidae', 'Procellariidae', 'Spheniscidae', 'Pelecanidae', 'Phalacrocoracidae',
  'Haematopodidae', 'Scolopacidae', 'Charadriidae', 'Hydrobatidae', 'Diomedeidae', 'Fregatidae',
  'Phaethontidae', 'Stercorariidae', 'Delphinidae', 'Balaenopteridae', 'Otariidae', 'Phocidae',
  'Cheloniidae', 'Dermochelyidae', 'Elapidae_marine', 'Anhingidae', 'Podicipedidae', 'Recurvirostridae',
  'Scleractinia', 'Actiniidae', 'Ocypodidae', 'Grapsidae', 'Portunidae', 'Mytilidae', 'Ostreidae',
  'Patellidae', 'Littorinidae', 'Neritidae', 'Muricidae', 'Cypraeidae', 'Conidae', 'Octopodidae',
  'Aplysiidae', 'Chromodorididae', 'Dorididae', 'Veneridae', 'Pectinidae', 'Cardiidae', 'Trochidae',
  'Turbinidae', 'Haliotidae', 'Chitonidae', 'Balanidae', 'Tetraclitidae', 'Physaliidae', 'Pelagiidae',
]);

const INTRODUCED_GENERA_OR_SPECIES = new Set([
  'cinnamomum camphora', 'lantana camara', 'ligustrum lucidum', 'ligustrum sinense',
  'anredera cordifolia', 'dolichandra unguis-cati', 'ochna serrulata', 'solanum mauritianum',
  'tradescantia fluminensis', 'ageratina adenophora', 'ageratina riparia', 'bidens pilosa',
  'senna pendula', 'erythrina crista-galli', 'erythrina x sykesii', 'asparagus aethiopicus',
  'asparagus africanus', 'asparagus plumosus', 'passiflora suberosa', 'passiflora edulis',
  'ipomoea cairica', 'ipomoea indica', 'cardiospermum grandiflorum', 'cestrum parqui',
  'cestrum nocturnum', 'coffea arabica', 'psidium cattleyanum', 'schefflera actinophylla',
  'syagrus romanzoffiana', 'nephrolepis cordifolia', 'bryophyllum delagoense', 'lilium formosanum',
  'sphagneticola trilobata', 'setaria sphacelata', 'cenchrus clandestinus', 'paspalum mandiocanum',
  'rhinella marina', 'bufo marinus', 'columba livia', 'acridotheres tristis', 'streptopelia chinensis',
  'passer domesticus', 'sturnus vulgaris', 'vulpes vulpes', 'felis catus', 'sus scrofa',
  'oryctolagus cuniculus', 'lepus europaeus', 'rattus rattus', 'mus musculus', 'cervus timorensis',
  'apis mellifera', 'hemidactylus frenatus', 'bradybaena similaris', 'cornu aspersum',
]);

const OPEN_LICENSES = new Set(['cc0', 'cc-by', 'cc-by-sa', 'pd']);

async function fetchJson(url: string, retries = 4): Promise<any | null> {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'BigScrubShowcase/2.0 (https://bigscrub.com.au; educational biodiversity atlas)',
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
      await sleep(1200 * (i + 1));
    }
  }
  return null;
}

interface CandidateTaxon {
  taxon_id: number;
  scientific_name: string;
  preferred_common_name: string;
  iconic_taxon_name: string;
  total_obs: number;
  remnant_counts: Record<string, number>;
  default_photo?: {
    url: string;
    license_code: string;
    attribution: string;
  } | null;
}

const candidates = new Map<number, CandidateTaxon>();

function recordResult(remnantSlug: string, item: any) {
  const t = item?.taxon;
  if (!t || !t.id || !t.name) return;
  // Require strict binomial species name (2 words, no hybrids/sp.)
  const sci = String(t.name).trim();
  const parts = sci.split(/\s+/);
  if (parts.length !== 2) return;
  if (INTRODUCED_GENERA_OR_SPECIES.has(sci.toLowerCase())) return;

  const existing = candidates.get(t.id);
  const cnt = Number(item.count || 1);
  if (existing) {
    existing.total_obs += cnt;
    existing.remnant_counts[remnantSlug] = (existing.remnant_counts[remnantSlug] || 0) + cnt;
    if (!existing.preferred_common_name && t.preferred_common_name) {
      existing.preferred_common_name = String(t.preferred_common_name);
    }
  } else {
    candidates.set(t.id, {
      taxon_id: Number(t.id),
      scientific_name: sci,
      preferred_common_name: String(t.preferred_common_name || '').trim(),
      iconic_taxon_name: String(t.iconic_taxon_name || ''),
      total_obs: cnt,
      remnant_counts: { [remnantSlug]: cnt },
      default_photo: t.default_photo?.url
        ? {
            url: String(t.default_photo.medium_url || t.default_photo.url)
              .replace('/square.', '/large.')
              .replace('/medium.', '/large.'),
            license_code: String(t.default_photo.license_code || '').toLowerCase(),
            attribution: String(t.default_photo.attribution || ''),
          }
        : null,
    });
  }
}

async function queryRemnantSpecies() {
  console.log(`🌿 Querying iNaturalist Research-Grade native species across all ${REMNANTS.length} Big Scrub remnants...`);

  // Query each remnant by broad kingdom/iconic groups so we get rich per-remnant checklists
  const groupBatches = [
    'Plantae',
    'Aves,Mammalia,Reptilia,Amphibia',
    'Insecta,Arachnida,Mollusca,Fungi',
  ];

  for (const rem of REMNANTS) {
    const radius = REMNANT_RADIUS_KM[rem.slug] ?? 2.5;
    let remTotal = 0;
    for (const iconic of groupBatches) {
      const url =
        `https://api.inaturalist.org/v1/observations/species_counts` +
        `?lat=${rem.lat}&lng=${rem.lng}&radius=${radius}` +
        `&quality_grade=research&native=true&introduced=false&hrank=species&lrank=species` +
        `&preferred_place_id=6744&iconic_taxa=${encodeURIComponent(iconic)}&per_page=200`;
      const data = await fetchJson(url);
      const results = data?.results || [];
      for (const item of results) {
        recordResult(rem.slug, item);
      }
      remTotal += results.length;
      await sleep(550);
    }
    console.log(`   ✓ ${rem.name} (${radius} km): ${remTotal} taxon-records collected (unique so far: ${candidates.size})`);
  }

  // Also fetch high-confidence threatened native species across the core Big Scrub plateau bbox
  // so rare/threatened Big Scrub endemics are never missed!
  console.log('🛡️  Querying Threatened native species across the Big Scrub plateau...');
  const threatenedUrl =
    `https://api.inaturalist.org/v1/observations/species_counts` +
    `?swlat=-28.92&swlng=153.24&nelat=-28.56&nelng=153.60` +
    `&quality_grade=research&native=true&introduced=false&threatened=true&hrank=species&lrank=species` +
    `&preferred_place_id=6744&per_page=200`;
  const thData = await fetchJson(threatenedUrl);
  for (const item of thData?.results || []) {
    recordResult('big-scrub-bioregion', item);
  }
  console.log(`   ✓ Threatened plateau sweep complete. Total unique candidate taxa: ${candidates.size}`);
}

function mapStatusName(raw: string): string {
  const s = (raw || '').toLowerCase();
  if (s.includes('critically')) return 'Critically Endangered';
  if (s.includes('endangered') && !s.includes('near')) return 'Endangered';
  if (s.includes('vulnerable')) return 'Vulnerable';
  if (s.includes('near threatened')) return 'Near Threatened';
  return 'Least Concern';
}

function extractNswAndEpbc(statuses: any[]): { nsw: string; epbc: string } {
  let nsw = 'Least Concern';
  let epbc = 'Not Listed';
  const rank = (s: string) =>
    s === 'Critically Endangered' ? 4 : s === 'Endangered' ? 3 : s === 'Vulnerable' ? 2 : s === 'Near Threatened' ? 1 : 0;

  for (const cs of statuses || []) {
    const placeName = String(cs.place?.name || '').toLowerCase();
    const auth = String(cs.authority || '').toLowerCase();
    const mapped = mapStatusName(cs.status_name || cs.status || '');
    if (placeName === 'new south wales' || auth.includes('new south wales') || auth.includes('nsw')) {
      if (rank(mapped) > rank(nsw)) nsw = mapped;
    } else if (placeName === 'australia' || auth.includes('epbc') || auth.includes('australia')) {
      if (rank(mapped) > rank(epbc) && mapped !== 'Least Concern') epbc = mapped;
    }
  }
  return { nsw, epbc };
}

async function enrichCandidates() {
  // Pre-filter candidates by target quotas so we enrich ~950 top candidates (ensuring 650-780 survive strict native/family/photo checks)
  const all = Array.from(candidates.values());
  const byBucket: Record<string, CandidateTaxon[]> = {
    Plantae: [],
    Aves: [],
    Mammalia: [],
    Reptilia: [],
    Amphibia: [],
    Invertebrates: [],
    Fungi: [],
  };

  for (const c of all) {
    if (c.iconic_taxon_name === 'Plantae') byBucket.Plantae.push(c);
    else if (c.iconic_taxon_name === 'Aves') byBucket.Aves.push(c);
    else if (c.iconic_taxon_name === 'Mammalia') byBucket.Mammalia.push(c);
    else if (c.iconic_taxon_name === 'Reptilia') byBucket.Reptilia.push(c);
    else if (c.iconic_taxon_name === 'Amphibia') byBucket.Amphibia.push(c);
    else if (c.iconic_taxon_name === 'Fungi') byBucket.Fungi.push(c);
    else if (['Insecta', 'Arachnida', 'Mollusca'].includes(c.iconic_taxon_name)) byBucket.Invertebrates.push(c);
  }

  const scoreCandidate = (c: CandidateTaxon) => {
    const hasName = c.preferred_common_name ? 10 : 0;
    const hasOpenPhoto = c.default_photo && OPEN_LICENSES.has(c.default_photo.license_code) ? 8 : 0;
    const remCount = Object.keys(c.remnant_counts).filter((k) => k !== 'big-scrub-bioregion').length;
    const threatenedBonus = c.remnant_counts['big-scrub-bioregion'] ? 25 : 0;
    return threatenedBonus + hasName + hasOpenPhoto + remCount * 4 + Math.min(c.total_obs, 40);
  };

  const quotas: Record<string, number> = {
    Plantae: 420,
    Aves: 175,
    Mammalia: 45,
    Reptilia: 55,
    Amphibia: 35,
    Invertebrates: 120,
    Fungi: 65,
  };

  const selected: CandidateTaxon[] = [];
  for (const [bucket, list] of Object.entries(byBucket)) {
    list.sort((a, b) => scoreCandidate(b) - scoreCandidate(a));
    const take = list.slice(0, quotas[bucket] || 50);
    selected.push(...take);
    console.log(`   Bucket ${bucket}: ${list.length} found → keeping top ${take.length} for enrichment`);
  }

  // Batch enrich 30 taxa at a time via /v1/taxa/{ids}
  console.log(`🔬 Enriching ${selected.length} taxa with NSW/EPBC statuses, families, orders & summaries...`);
  const enriched: any[] = [];

  for (let i = 0; i < selected.length; i += 30) {
    const chunk = selected.slice(i, i + 30);
    const ids = chunk.map((c) => c.taxon_id).join(',');
    const data = await fetchJson(`https://api.inaturalist.org/v1/taxa/${ids}?preferred_place_id=6744`);
    const results: any[] = data?.results || [];
    const byId = new Map(results.map((r) => [Number(r.id), r]));

    for (const cand of chunk) {
      const full = byId.get(cand.taxon_id);
      if (!full) continue;
      if (full.is_active === false) continue;

      const ancestors: any[] = full.ancestors || [];
      const family = ancestors.find((a) => a.rank === 'family')?.name || 'Unknown';
      const order = ancestors.find((a) => a.rank === 'order')?.name || '';
      const cls = ancestors.find((a) => a.rank === 'class')?.name || '';
      const phylum = ancestors.find((a) => a.rank === 'phylum')?.name || '';

      if (EXCLUDED_FAMILIES.has(family)) continue;

      // Skip marine molluscs/snails (keep terrestrial land snails/slugs: Stylommatophora, Cyclophoridae, Helicarionidae, Camaenidae, etc.)
      if (cand.iconic_taxon_name === 'Mollusca') {
        const isTerrestrial =
          order === 'Stylommatophora' ||
          order === 'Architaenioglossa' ||
          ['Camaenidae', 'Helicarionidae', 'Caryodidae', 'Rhytididae', 'Athoracophoridae', 'Rathouisiidae', 'Punctidae', 'Charopidae', 'Diplommatinidae', 'Hydrocenidae', 'Pupinidae'].includes(family);
        if (!isTerrestrial) continue;
      }

      const { nsw, epbc } = extractNswAndEpbc(full.conservation_statuses || []);
      const wikiSummary = String(full.wikipedia_summary || '')
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      const commonName = String(full.preferred_common_name || cand.preferred_common_name || '').trim();
      // For insects/spiders/fungi without any common name AND low obs, skip obscure micro-moths unless notable
      if (
        ['Insecta', 'Arachnida', 'Mollusca', 'Fungi'].includes(cand.iconic_taxon_name) &&
        !commonName &&
        cand.total_obs < 8 &&
        nsw === 'Least Concern'
      ) {
        continue;
      }

      const remnantSlugs = Object.keys(cand.remnant_counts).filter((s) => s !== 'big-scrub-bioregion');

      const dp = full.default_photo;
      const openPhoto =
        dp?.url && OPEN_LICENSES.has(String(dp.license_code || '').toLowerCase())
          ? {
              url: String(dp.medium_url || dp.url).replace('/square.', '/large.').replace('/medium.', '/large.'),
              license_code: String(dp.license_code).toLowerCase(),
              attribution: String(dp.attribution || ''),
            }
          : cand.default_photo && OPEN_LICENSES.has(cand.default_photo.license_code)
            ? cand.default_photo
            : null;

      enriched.push({
        taxon_id: cand.taxon_id,
        scientific_name: cand.scientific_name,
        common_name: commonName,
        iconic_taxon_name: cand.iconic_taxon_name,
        family,
        order,
        class_name: cls,
        phylum,
        nsw_status: nsw,
        epbc_status: epbc,
        wikipedia_summary: wikiSummary,
        wikipedia_url: full.wikipedia_url || '',
        total_obs: cand.total_obs,
        remnant_slugs: remnantSlugs,
        remnant_counts: cand.remnant_counts,
        open_photo: openPhoto,
      });
    }

    if ((i + 30) % 150 === 0 || i + 30 >= selected.length) {
      console.log(`   Enriched ${Math.min(i + 30, selected.length)}/${selected.length} → kept ${enriched.length}`);
    }
    await sleep(500);
  }

  // Also save the full raw remnant-species map (scientific_name -> remnant_slugs) so our existing 219 curated species get exact remnant checklists!
  const allRemnantMap: Record<string, string[]> = {};
  for (const c of all) {
    const slugs = Object.keys(c.remnant_counts).filter((s) => s !== 'big-scrub-bioregion');
    if (slugs.length > 0) {
      allRemnantMap[c.scientific_name.toLowerCase()] = slugs;
    }
  }

  const out = {
    generated_at: new Date().toISOString(),
    enriched_count: enriched.length,
    remnant_occurrence_map: allRemnantMap,
    taxa: enriched,
  };
  fs.writeFileSync(OUT_PATH, JSON.stringify(out, null, 2));
  console.log(`✅ Saved ${enriched.length} enriched native Big Scrub taxa to ${OUT_PATH}`);
}

async function main() {
  await queryRemnantSpecies();
  await enrichCandidates();
}

main().catch((err) => {
  console.error('❌ Atlas fetch failed:', err);
  process.exit(1);
});
