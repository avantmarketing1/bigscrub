/**
 * Builds the canonical Big Scrub dataset by merging:
 *  1. All 118 Gold-Verified regen flora species from ../rainforest-regen/client/src/data/bigScrubSpecies.ts
 *  2. Threatened Big Scrub endemics, vines, ferns, palms, orchids & Koala food trees (scripts/extra-flora.ts)
 *  3. Authentic Big Scrub birds, mammals, reptiles, frogs, invertebrates & fungi (scripts/bigscrub-fauna-fungi.ts)
 *  4. Ecological food-web relationships, remnant checklists, and static GeoJSON/GPX trail & historic extent files.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BIG_SCRUB_SPECIES } from '../../rainforest-regen/client/src/data/bigScrubSpecies.ts';
import { EXTRA_FLORA } from './extra-flora.ts';
import { FAUNA_AND_FUNGI } from './bigscrub-fauna-fungi.ts';
import { REMNANTS } from '../src/data/remnants.ts';
import { TRAILS } from '../src/data/trails.ts';
import type { SpeciesRecord, TaxonGroup, FloraStratum } from '../src/data/types.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CACHE_DIR = path.join(__dirname, '.cache');
fs.mkdirSync(CACHE_DIR, { recursive: true });

function mapRegenStratumToGroup(stratum: string, family: string, commonName: string): TaxonGroup {
  const lower = commonName.toLowerCase();
  if (family === 'Arecaceae' || lower.includes('palm')) return 'palm';
  if (stratum === 'vine' || lower.includes('vine') || lower.includes('creeper')) return 'vine';
  if (stratum === 'epiphyte' || family === 'Orchidaceae') return 'epiphyte_orchid';
  if (lower.includes('fern')) return 'fern';
  if (stratum === 'groundcover') return 'herb_groundcover';
  if (stratum === 'understorey' && (lower.includes('shrub') || lower.includes('bush'))) return 'shrub';
  return 'tree';
}

function normalizeStratum(s: string): FloraStratum {
  if (s === 'midstorey' || s === 'mid_storey') return 'midstorey';
  if (s === 'groundcover_sedge') return 'groundcover';
  if (['emergent', 'canopy', 'understorey', 'groundcover', 'vine', 'epiphyte'].includes(s)) {
    return s as FloraStratum;
  }
  return 'canopy';
}

const byScientific = new Map<string, SpeciesRecord>();

// 1. Import all 118 Gold-Verified regen flora species from rainforest-regen!
for (const sp of BIG_SCRUB_SPECIES) {
  const sci = sp.botanicalName.trim();
  const status: string = sp.conservationStatus || 'Least Concern';
  const isThreatened = ['Vulnerable', 'Endangered', 'Critically Endangered'].includes(status);
  const lowerSci = sci.toLowerCase();
  const isMacadamia = lowerSci.startsWith('macadamia ');
  const isKoalaTree = [
    'eucalyptus tereticornis',
    'eucalyptus microcorys',
    'eucalyptus robusta',
    'eucalyptus propinqua',
  ].includes(lowerSci);

  const heightM = sp.matureHeightM ?? 12;
  const widthM = sp.matureWidthM ?? 6;
  const wildlife = sp.wildlifeValue || 'Supports native Big Scrub rainforest biodiversity and canopy structure.';
  const notes = sp.plantingNotes || 'Plant in local provenance tubestock across matching Northern Rivers landforms.';
  const normStratum = normalizeStratum(sp.stratum);

  const rec: SpeciesRecord = {
    slug: sp.id,
    scientific_name: sci,
    common_name: sp.commonName,
    alternate_names: [],
    kingdom: 'plantae',
    taxon_group: mapRegenStratumToGroup(normStratum, sp.family, sp.commonName),
    family: sp.family,
    nsw_status: status,
    epbc_status: isThreatened ? status : 'Not Listed',
    is_big_scrub_endemic: isThreatened && ['Proteaceae', 'Myrtaceae', 'Cunoniaceae', 'Sapindaceae'].includes(sp.family),
    is_keystone: normStratum === 'emergent' || lowerSci.startsWith('ficus ') || isMacadamia || isKoalaTree,
    is_sensitive_location: status === 'Endangered' || status === 'Critically Endangered',
    summary: `${sp.commonName} (${sci}) is an authentic Big Scrub ${normStratum} ${sp.succession} species in the ${sp.family} family, reaching ~${heightM} m tall. ${wildlife}`,
    description_md: `### Ecological Role in the Big Scrub\n${wildlife}\n\n### Regeneration & Site Notes\n${notes}${sp.bushFood ? `\n\n### Bush Food & Traditional Value\n${sp.bushFood}` : ''}`,
    identification_tips: `Mature height ~${heightM} m × ${widthM} m wide (${sp.family} family). ${normStratum} stratum, ${sp.succession} succession stage, ${sp.growthRate} growth rate.`,
    ecology_notes: wildlife,
    cultural_or_bushfood_notes: sp.bushFood,
    seasonality: {},
    data_tier: 'gold_regen',
    shop_bridge_slug: isMacadamia ? 'macadamia' : undefined,
    consulting_bridge_slug: isKoalaTree ? 'kpom' : isThreatened ? 'vmp' : undefined,
    flora: {
      stratum: normStratum,
      succession_stage: sp.succession === 'pioneer' || sp.succession === 'secondary' ? sp.succession : 'climax',
      landforms: sp.landforms,
      soils: sp.soils,
      aspects: sp.aspects,
      elev_min_m: sp.elevationMinM ?? 0,
      elev_max_m: sp.elevationMaxM ?? 800,
      waterlogging: sp.waterlogging || 'seasonal',
      frost_tolerance: sp.frost || 'moderate',
      wind_tolerance: sp.wind || 'moderate',
      height_m: heightM,
      width_m: widthM,
      spacing_min_m: sp.spacingMinM ?? 2,
      spacing_max_m: sp.spacingMaxM ?? 4,
      growth_rate: sp.growthRate || 'moderate',
      myrtle_rust_risk: sp.myrtleRustRisk || 'none',
      is_koala_food_tree: isKoalaTree,
      is_bush_food: Boolean(sp.bushFood),
      propagation_notes: notes,
      canopy_regen_slug: sp.id,
    },
    media: [],
  };

  byScientific.set(sci.toLowerCase(), rec);
}

// 2. Merge Extra Flora (enriching if already present, adding if new!)
for (const ef of EXTRA_FLORA) {
  const key = ef.scientific_name.toLowerCase();
  const existing = byScientific.get(key);
  if (existing) {
    existing.alternate_names = Array.from(new Set([...existing.alternate_names, ...(ef.alternate_names || [])]));
    existing.summary = ef.summary;
    existing.description_md = `### Ecological Role in the Big Scrub\n${ef.ecology_notes}\n\n### Field Identification\n${ef.identification_tips}${ef.cultural_or_bushfood_notes ? `\n\n### Cultural & Bush Food Notes\n${ef.cultural_or_bushfood_notes}` : ''}`;
    existing.identification_tips = ef.identification_tips;
    existing.ecology_notes = ef.ecology_notes;
    if (ef.cultural_or_bushfood_notes) existing.cultural_or_bushfood_notes = ef.cultural_or_bushfood_notes;
    if (ef.seasonality) existing.seasonality = ef.seasonality;
    if (ef.is_big_scrub_endemic) existing.is_big_scrub_endemic = true;
    if (ef.is_keystone) existing.is_keystone = true;
    if (ef.is_sensitive_location) existing.is_sensitive_location = true;
    if (ef.shop_bridge_slug) existing.shop_bridge_slug = ef.shop_bridge_slug;
    if (ef.consulting_bridge_slug) existing.consulting_bridge_slug = ef.consulting_bridge_slug;
    if (ef.is_koala_food_tree && existing.flora) existing.flora.is_koala_food_tree = true;
  } else {
    byScientific.set(key, {
      slug: ef.slug,
      scientific_name: ef.scientific_name,
      common_name: ef.common_name,
      alternate_names: ef.alternate_names || [],
      kingdom: 'plantae',
      taxon_group: ef.taxon_group,
      family: ef.family,
      nsw_status: ef.nsw_status,
      epbc_status: ef.epbc_status,
      is_big_scrub_endemic: Boolean(ef.is_big_scrub_endemic),
      is_keystone: Boolean(ef.is_keystone),
      is_sensitive_location: Boolean(ef.is_sensitive_location),
      summary: ef.summary,
      description_md: `### Ecological Role in the Big Scrub\n${ef.ecology_notes}\n\n### Field Identification\n${ef.identification_tips}${ef.cultural_or_bushfood_notes ? `\n\n### Cultural & Bush Food Notes\n${ef.cultural_or_bushfood_notes}` : ''}`,
      identification_tips: ef.identification_tips,
      ecology_notes: ef.ecology_notes,
      cultural_or_bushfood_notes: ef.cultural_or_bushfood_notes,
      seasonality: ef.seasonality || {},
      data_tier: 'verified',
      shop_bridge_slug: ef.shop_bridge_slug,
      consulting_bridge_slug: ef.consulting_bridge_slug,
      flora: {
        stratum: ef.stratum,
        succession_stage: ef.succession_stage,
        landforms: ef.landforms,
        soils: ef.soils,
        aspects: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'flat'],
        elev_min_m: 0,
        elev_max_m: 750,
        waterlogging: ef.landforms.includes('waterlogged') ? 'tolerates' : 'seasonal',
        frost_tolerance: 'moderate',
        wind_tolerance: 'moderate',
        height_m: ef.height_m,
        width_m: ef.width_m,
        spacing_min_m: ef.spacing_min_m,
        spacing_max_m: ef.spacing_max_m,
        growth_rate: ef.growth_rate,
        myrtle_rust_risk: ef.myrtle_rust_risk || 'none',
        is_koala_food_tree: Boolean(ef.is_koala_food_tree),
        is_bush_food: Boolean(ef.is_bush_food),
        propagation_notes: ef.ecology_notes,
        canopy_regen_slug: ef.slug,
      },
      media: [],
    });
  }
}

// 3. Add Fauna & Fungi
for (const ff of FAUNA_AND_FUNGI) {
  const key = ff.scientific_name.toLowerCase();
  if (byScientific.has(key)) continue;
  byScientific.set(key, {
    slug: ff.slug,
    scientific_name: ff.scientific_name,
    common_name: ff.common_name,
    alternate_names: ff.alternate_names || [],
    kingdom: ff.kingdom,
    taxon_group: ff.taxon_group,
    family: ff.family,
    nsw_status: ff.nsw_status,
    epbc_status: ff.epbc_status,
    is_big_scrub_endemic: Boolean(ff.is_big_scrub_endemic),
    is_keystone: Boolean(ff.is_keystone),
    is_sensitive_location: Boolean(ff.is_sensitive_location),
    summary: ff.summary,
    description_md: `### Role in the Big Scrub Ecosystem\n${ff.ecology_notes}\n\n### Field Identification\n${ff.identification_tips}${ff.call_description ? `\n\n### Distinctive Call\n${ff.call_description}` : ''}\n\n### How Landowners Can Support This Species\n${ff.landowner_habitat_advice}`,
    identification_tips: ff.identification_tips,
    ecology_notes: ff.ecology_notes,
    seasonality: ff.seasonality || {},
    data_tier: 'verified',
    shop_bridge_slug: ff.shop_bridge_slug,
    consulting_bridge_slug: ff.consulting_bridge_slug,
    fauna: {
      activity_pattern: ff.activity_pattern || 'diurnal',
      diet_guild: ff.diet_guild || 'Omnivore',
      habitat_stratum: ff.habitat_stratum || 'Subtropical rainforest',
      call_description: ff.call_description,
      landowner_habitat_advice: ff.landowner_habitat_advice,
    },
    media: [],
  });
}

const speciesList = Array.from(byScientific.values()).sort((a, b) => {
  if (a.is_keystone !== b.is_keystone) return a.is_keystone ? -1 : 1;
  return a.common_name.localeCompare(b.common_name);
});

// 4. Build Ecological Food-Web Relationships
const bySlug = new Map(speciesList.map((s) => [s.slug, s]));
const rawRelationships: Array<[string, string, 'feeds_on' | 'disperses_seeds_of' | 'pollinates' | 'larval_host' | 'roosts_or_nests_in', string]> = [
  ['ptilinopus-magnificus', 'ficus-watkinsiana', 'disperses_seeds_of', 'Wompoo Fruit-Doves feast on ripe Strangler Figs and disperse intact seeds across Big Scrub remnants.'],
  ['ptilinopus-magnificus', 'ficus-macrophylla', 'disperses_seeds_of', 'Major canopy fruit source for Wompoo Fruit-Doves year-round.'],
  ['ptilinopus-magnificus', 'elaeocarpus-grandis', 'disperses_seeds_of', 'Blue Quandong fruits are a staple winter food for Wompoo Fruit-Doves.'],
  ['ptilinopus-regina', 'ficus-watkinsiana', 'disperses_seeds_of', 'Rose-crowned Fruit-Doves track fruiting figs between fragmented Big Scrub patches.'],
  ['ptilinopus-regina', 'archontophoenix-cunninghamiana', 'disperses_seeds_of', 'Ripe crimson Bangalow Palm berries sustain migrating fruit-doves.'],
  ['lopholaimus-antarcticus', 'archontophoenix-cunninghamiana', 'disperses_seeds_of', 'Flocks of Topknot Pigeons carry Bangalow Palm seeds kilometres across the plateau.'],
  ['lopholaimus-antarcticus', 'livistona-australis', 'disperses_seeds_of', 'Key long-distance seed disperser for Cabbage Tree Palms.'],
  ['lopholaimus-antarcticus', 'ficus-macrophylla', 'disperses_seeds_of', 'Canopy fig crops feed large nomadic flocks of Topknot Pigeons.'],
  ['pteropus-poliocephalus', 'ficus-watkinsiana', 'disperses_seeds_of', 'Grey-headed Flying-Foxes carry fig seeds up to 50 km overnight between remnants.'],
  ['pteropus-poliocephalus', 'ficus-macrophylla', 'disperses_seeds_of', 'Night-time keystone seed disperser for Moreton Bay Figs.'],
  ['pteropus-poliocephalus', 'eucalyptus-tereticornis', 'pollinates', 'Flying-foxes pollinate Forest Red Gum blossoms across the Northern Rivers.'],
  ['pteropus-poliocephalus', 'eucalyptus-robusta', 'pollinates', 'Swamp Mahogany winter nectar is a critical lifeline for Grey-headed Flying-Foxes.'],
  ['phascolarctos-cinereus', 'eucalyptus-tereticornis', 'feeds_on', 'Forest Red Gum is the #1 primary Koala food tree in Lismore Shire.'],
  ['phascolarctos-cinereus', 'eucalyptus-microcorys', 'feeds_on', 'Tallowwood is a top preferred Koala browse tree on Big Scrub basalt ridges.'],
  ['phascolarctos-cinereus', 'eucalyptus-robusta', 'feeds_on', 'Swamp Mahogany supports lowland and coastal Northern Rivers Koalas.'],
  ['phascolarctos-cinereus', 'eucalyptus-propinqua', 'feeds_on', 'Small-fruited Grey Gum is a primary Koala food tree across Lismore hills.'],
  ['ornithoptera-richmondia', 'pararistolochia-praevenosa', 'larval_host', 'Richmond Birdwing caterpillars depend almost exclusively on this native Big Scrub vine.'],
  ['tetragonula-carbonaria', 'macadamia-tetraphylla', 'pollinates', 'Native stingless bees are premier natural pollinators of wild and orchard Macadamias.'],
  ['tetragonula-carbonaria', 'dendrobium-speciosum', 'pollinates', 'Stingless bees pollinate King Orchids blooming high in emergent Big Scrub trees.'],
  ['sericulus-chrysocephalus', 'cissus-antarctica', 'feeds_on', 'Regent Bowerbirds feed heavily on Kangaroo Vine berries along rainforest edges.'],
  ['sericulus-chrysocephalus', 'linospadix-monostachyos', 'disperses_seeds_of', 'Bright crimson Walking Stick Palm berries attract Regent Bowerbirds.'],
  ['ptilonorhynchus-violaceus', 'alpinia-caerulea', 'disperses_seeds_of', 'Satin Bowerbirds eat Native Ginger berries and use the cobalt blue fruits at their bowers.'],
  ['sphecotheres-vieilloti', 'ficus-macrophylla', 'disperses_seeds_of', 'Australasian Figbird flocks strip fruiting figs and spread seeds into paddocks.'],
  ['meliphaga-lewinii', 'cissus-antarctica', 'disperses_seeds_of', 'Lewin’s Honeyeaters carry Kangaroo Vine and pioneer berries into regenerating land.'],
  ['ailuroedus-crassirostris', 'ficus-watkinsiana', 'feeds_on', 'Green Catbirds rely heavily on canopy figs and lilly pillies year-round.'],
  ['tyto-tenebricosa', 'eucalyptus-pilularis', 'roosts_or_nests_in', 'Sooty Owls require massive old-growth trunk hollows for nesting.'],
  ['ninox-strenua', 'eucalyptus-pilularis', 'roosts_or_nests_in', 'Powerful Owls breed inside deep hollows of ancient emergent Blackbutts and gums.'],
  ['petaurus-australis', 'eucalyptus-microcorys', 'feeds_on', 'Yellow-bellied Gliders tap winter sap and nectar from towering Tallowwoods.'],
  ['syconycteris-australis', 'archontophoenix-cunninghamiana', 'roosts_or_nests_in', 'Common Blossom-bats roost solitarily beneath shaded Bangalow Palm fronds by day.'],
];

const validRelationships = rawRelationships.filter(([s, t]) => bySlug.has(s) && bySlug.has(t));

// 5. Generate Static GeoJSON & GPX files in public/data/
const dataDir = path.join(ROOT, 'public', 'data');
const trailsDir = path.join(dataDir, 'trails');
fs.mkdirSync(trailsDir, { recursive: true });

// Historic ~75,000 ha Big Scrub approximate plateau footprint (Lismore–Alstonville–Ballina–Byron–Bangalow–Clunes–Dunoon–The Channon)
const historicExtentGeoJson = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        name: 'Historic Big Scrub Subtropical Rainforest (~75,000 ha)',
        era: 'Pre-1840s Continuous Lowland Rainforest',
        description: 'Originally the largest continuous expanse of lowland subtropical rainforest in Australia, growing on fertile krasnozem red basalt soils derived from the Tweed Shield Volcano.',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [153.26, -28.83], // Lismore west
          [153.27, -28.74], // Koonorigan / Tullera
          [153.29, -28.65], // Modanville / The Channon foothills
          [153.33, -28.61], // Dunoon / Rocky Creek Dam edge
          [153.40, -28.60], // Whian Whian / Rosebank
          [153.47, -28.62], // Federal / Mullumbimby foothills
          [153.54, -28.66], // Byron hinterland / Myocum
          [153.57, -28.72], // Bangalow / Newrybar
          [153.57, -28.81], // Tintenbar / Lennox escarpment
          [153.51, -28.87], // Ballina western plateau
          [153.43, -28.92], // Alstonville / Victoria Park / Wardell edge
          [153.35, -28.90], // Rous / Meerschaum Vale
          [153.29, -28.86], // Goonellabah / Tregeagle
          [153.26, -28.83],
        ]],
      },
    },
  ],
};
fs.writeFileSync(path.join(dataDir, 'historic-big-scrub.geojson'), JSON.stringify(historicExtentGeoJson, null, 2));

const remnantsGeoJson = {
  type: 'FeatureCollection',
  features: REMNANTS.map((r) => ({
    type: 'Feature',
    properties: {
      slug: r.slug,
      name: r.name,
      suburb: r.suburb,
      lga: r.lga,
      area_ha: r.area_ha,
      public_access: r.public_access,
      summary: r.summary,
    },
    geometry: {
      type: 'Point',
      coordinates: [r.lng, r.lat],
    },
  })),
};
fs.writeFileSync(path.join(dataDir, 'remnants.geojson'), JSON.stringify(remnantsGeoJson, null, 2));

for (const tr of TRAILS) {
  // Preserve surveyed OpenStreetMap trail GeoJSON/GPX if already fetched by scripts/fetch-osm-geometries.ts
  const geoPath = path.join(trailsDir, `${tr.slug}.geojson`);
  const gpxPath = path.join(trailsDir, `${tr.slug}.gpx`);
  if (!fs.existsSync(geoPath)) {
    const geo = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {
            slug: tr.slug,
            name: tr.name,
            distance_km: tr.distance_km,
            grade: tr.grade,
            remnant_slug: tr.remnant_slug,
          },
          geometry: {
            type: 'LineString',
            coordinates: tr.coordinates,
          },
        },
      ],
    };
    fs.writeFileSync(geoPath, JSON.stringify(geo, null, 2));
  }

  if (!fs.existsSync(gpxPath)) {
    const trkpts = tr.coordinates
      .map(([lng, lat]) => `      <trkpt lat="${lat}" lon="${lng}"></trkpt>`)
      .join('\n');
    const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="bigscrub.com.au" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${tr.name.replace(/&/g, '&amp;')}</name>
    <desc>${tr.description_md.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</desc>
  </metadata>
  <trk>
    <name>${tr.name.replace(/&/g, '&amp;')}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>
`;
    fs.writeFileSync(gpxPath, gpx);
  }
}

// Save canonical dataset bundle for harvest-media.ts and SQL generation
const bundle = {
  generated_at: new Date().toISOString(),
  counts: {
    total: speciesList.length,
    flora: speciesList.filter((s) => s.kingdom === 'plantae').length,
    fauna: speciesList.filter((s) => s.kingdom === 'animalia').length,
    fungi: speciesList.filter((s) => s.kingdom === 'fungi').length,
    remnants: REMNANTS.length,
    trails: TRAILS.length,
    relationships: validRelationships.length,
  },
  species: speciesList,
  relationships: validRelationships,
  remnants: REMNANTS,
  trails: TRAILS,
};

fs.writeFileSync(path.join(CACHE_DIR, 'canonical-dataset.json'), JSON.stringify(bundle, null, 2));
console.log('✅ Built canonical Big Scrub dataset:', bundle.counts);
