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
import { EXTRA_LOCAL_FUNGI } from './extra-local-fungi.ts';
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

// 3a. Add Curated Local Big Scrub & Northern Rivers Macrofungi (scripts/extra-local-fungi.ts)
for (const lf of EXTRA_LOCAL_FUNGI) {
  const key = lf.scientific_name.toLowerCase();
  if (byScientific.has(key)) continue;
  const slug = lf.scientific_name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  byScientific.set(key, {
    slug,
    scientific_name: lf.scientific_name,
    common_name: lf.common_name,
    alternate_names: lf.alternate_names || [],
    kingdom: 'fungi',
    taxon_group: 'fungus',
    family: lf.family,
    nsw_status: 'Least Concern',
    epbc_status: 'Not Listed',
    is_big_scrub_endemic: false,
    is_keystone: Boolean(lf.is_keystone),
    is_sensitive_location: false,
    summary: lf.summary,
    description_md: `### Role in the Big Scrub Ecosystem\n${lf.ecology_notes}\n\n### Field Identification\n${lf.identification_tips}\n\n### How Landowners Can Support This Species\n${lf.landowner_habitat_advice}`,
    identification_tips: lf.identification_tips,
    ecology_notes: lf.ecology_notes,
    seasonality: lf.seasonality || {},
    data_tier: 'verified',
    shop_bridge_slug: 'mushrooms',
    fauna: {
      activity_pattern: 'cathemeral',
      diet_guild: lf.diet_guild,
      habitat_stratum: lf.habitat_stratum,
      landowner_habitat_advice: lf.landowner_habitat_advice,
    },
    media: [],
  });
}

// 3b. Merge Enriched 13-Remnant Native Big Scrub Atlas (scripts/.cache/atlas-enriched.json)
const atlasPath = path.join(CACHE_DIR, 'atlas-enriched.json');
const FERN_FAMILIES = new Set([
  'Aspleniaceae', 'Blechnaceae', 'Cyatheaceae', 'Davalliaceae', 'Dennstaedtiaceae', 'Dicksoniaceae',
  'Dryopteridaceae', 'Gleicheniaceae', 'Hymenophyllaceae', 'Lygodiaceae', 'Nephrolepidaceae',
  'Osmundaceae', 'Polypodiaceae', 'Pteridaceae', 'Thelypteridaceae', 'Psilotaceae', 'Athyriaceae',
  'Tectariaceae', 'Lindsaeaceae', 'Marattiaceae', 'Ophioglossaceae', 'Schizaeaceae', 'Selaginellaceae', 'Lycopodiaceae',
]);
const VINE_FAMILIES = new Set([
  'Vitaceae', 'Passifloraceae', 'Smilacaceae', 'Menispermaceae', 'Aristolochiaceae', 'Ripogonaceae',
  'Luzuriagaceae', 'Convolvulaceae', 'Cucurbitaceae', 'Flagellariaceae', 'Dioscoreaceae', 'Dilleniaceae',
]);
const HERB_FAMILIES = new Set([
  'Poaceae', 'Cyperaceae', 'Juncaceae', 'Zingiberaceae', 'Commelinaceae', 'Araceae', 'Liliaceae',
  'Asphodelaceae', 'Asteraceae', 'Violaceae', 'Oxalidaceae', 'Acanthaceae', 'Plantaginaceae',
  'Apiaceae', 'Caryophyllaceae', 'Ranunculaceae', 'Goodeniaceae', 'Campanulaceae', 'Haloragaceae',
  'Polygonaceae', 'Brassicaceae', 'Iridaceae', 'Amaryllidaceae', 'Hypoxidaceae', 'Philydraceae',
  'Pontederiaceae', 'Alismataceae', 'Hydrocharitaceae', 'Typhaceae', 'Droseraceae', 'Lentibulariaceae',
  'Gesneriaceae', 'Urticaceae', 'Peperomiaceae', 'Piperaceae', 'Amaranthaceae', 'Onagraceae',
]);
const SHRUB_FAMILIES = new Set([
  'Ericaceae', 'Thymelaeaceae', 'Solanaceae', 'Rubiaceae', 'Monimiaceae', 'Lamiaceae', 'Melastomataceae',
  'Verbenaceae', 'Goodeniaceae', 'Scrophulariaceae', 'Phrymaceae', 'Phyllanthaceae', 'Acanthaceae',
]);
const HIGH_MYRTLE_RUST_GENERA = new Set([
  'rhodamnia', 'rhodomyrtus', 'gossia', 'lenwebbia', 'archirhodomyrtus', 'decaspermum', 'austromyrtus',
]);

function slugifySci(sci: string): string {
  return sci
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function titleCaseName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

function classifyPlantGroup(t: any): { group: TaxonGroup; stratum: FloraStratum; heightM: number; spacing: [number, number] } {
  const fam = String(t.family || '');
  const cls = String(t.class_name || '');
  const ord = String(t.order || '');
  const text = `${t.common_name || ''} ${t.wikipedia_summary || ''}`.toLowerCase();
  const genus = String(t.scientific_name || '').split(' ')[0].toLowerCase();

  if (fam === 'Orchidaceae' || ['platycerium', 'dendrobium', 'sarcochilus', 'bulbophyllum', 'cymbidium', 'plectorrhiza'].includes(genus)) {
    return { group: 'epiphyte_orchid', stratum: 'epiphyte', heightM: 0.6, spacing: [0.5, 1.5] };
  }
  if (fam === 'Arecaceae' || text.includes(' palm')) {
    return { group: 'palm', stratum: 'midstorey', heightM: 12, spacing: [2, 4] };
  }
  if (FERN_FAMILIES.has(fam) || cls === 'Polypodiopsida' || cls === 'Lycopodiopsida' || ord.endsWith('ales') && text.includes('fern')) {
    const isTreeFern = fam === 'Cyatheaceae' || fam === 'Dicksoniaceae' || text.includes('tree fern');
    return { group: 'fern', stratum: isTreeFern ? 'understorey' : 'groundcover', heightM: isTreeFern ? 5 : 1.0, spacing: isTreeFern ? [1.5, 3] : [0.5, 1.2] };
  }
  if (
    VINE_FAMILIES.has(fam) ||
    ['pandorea', 'parsonsia', 'marsdenia', 'hoya', 'cissus', 'tetrastigma', 'cayratia', 'smilax', 'ripogonum', 'stephania', 'sarcopetalum', 'calamus', 'eustrephus', 'geitonoplesium', 'hibbertia', 'clematis', 'jasminum', 'tylophora', 'piper'].includes(genus) ||
    /\b(vine|creeper|liana|climber|climbing|twiner)\b/.test(text)
  ) {
    return { group: 'vine', stratum: 'vine', heightM: 12, spacing: [2, 4] };
  }
  if (
    HERB_FAMILIES.has(fam) ||
    ['lomandra', 'dianella', 'alpinia', 'crinum', 'helmholtzia', 'pollia', 'commelina', 'viola', 'hydrocotyle', 'centella', 'pigea'].includes(genus) ||
    /\b(herbaceous|perennial herb|annual herb|sedge|grass|rush|groundcover|lily|ginger|orchid)\b/.test(text)
  ) {
    return { group: 'herb_groundcover', stratum: 'groundcover', heightM: 0.8, spacing: [0.5, 1.2] };
  }
  if (
    (SHRUB_FAMILIES.has(fam) && !/\b(large tree|tall tree|canopy tree|rainforest tree)\b/.test(text)) ||
    (/\b(shrub|understorey bush|small shrub)\b/.test(text) && !/\b(tall tree|large tree|emergent|canopy tree)\b/.test(text))
  ) {
    return { group: 'shrub', stratum: 'understorey', heightM: 3.5, spacing: [1.5, 2.5] };
  }
  return { group: 'tree', stratum: 'canopy', heightM: 16, spacing: [2, 4] };
}

function classifyFaunaGroup(t: any): { kingdom: 'animalia' | 'fungi'; group: TaxonGroup; activity: 'diurnal' | 'nocturnal' | 'crepuscular' | 'cathemeral'; diet: string; stratum: string } {
  const ic = String(t.iconic_taxon_name || '');
  const ord = String(t.order || '');
  const fam = String(t.family || '');
  const text = `${t.common_name || ''} ${t.wikipedia_summary || ''}`.toLowerCase();

  if (ic === 'Fungi') {
    return { kingdom: 'fungi', group: 'fungus', activity: 'cathemeral', diet: 'Saprotrophic / Mycorrhizal Decomposer', stratum: 'Rainforest floor, leaf litter & decaying timber' };
  }
  if (ic === 'Aves') {
    const nocturnal = ord === 'Strigiformes' || ord === 'Caprimulgiformes' || fam === 'Podargidae' || text.includes('owl') || text.includes('nightjar') || text.includes('frogmouth');
    const diet = /dove|pigeon|figbird|bowerbird|catbird|fruit|berry/.test(text)
      ? 'Frugivore & Seed Disperser'
      : /honeyeater|lorikeet|nectar|blossom/.test(text)
        ? 'Nectarivore & Pollinator'
        : /owl|hawk|eagle|kite|falcon|goshawk|butcherbird|kookaburra/.test(text)
          ? 'Carnivore / Predator'
          : 'Insectivore / Omnivore';
    return { kingdom: 'animalia', group: 'bird', activity: nocturnal ? 'nocturnal' : 'diurnal', diet, stratum: 'Rainforest canopy, midstorey & forest edges' };
  }
  if (ic === 'Mammalia') {
    const nocturnal = !/wallaby|pademelon|platypus|echidna/.test(text) || /bat|glider|possum|bandicoot|quoll|antechinus|flying-fox|koala/.test(text);
    const diet = /flying-fox|blossom-bat/.test(text)
      ? 'Frugivore / Nectarivore'
      : /wallaby|pademelon|koala|possum|glider/.test(text)
        ? 'Herbivore / Folivore'
        : /quoll|antechinus|dunnart|bat|myotis|chalinolobus/.test(text)
          ? 'Insectivore / Carnivore'
          : 'Omnivore';
    return { kingdom: 'animalia', group: 'mammal', activity: nocturnal ? 'nocturnal' : 'crepuscular', diet, stratum: 'Subtropical rainforest canopy, hollows & understorey' };
  }
  if (ic === 'Reptilia') {
    const nocturnal = /gecko|python|blind snake|bandy-bandy|small-eyed|cat snake|leaf-tailed/.test(text);
    const diet = /snake|python|monitor|goanna/.test(text) ? 'Carnivore' : 'Insectivore / Omnivore';
    return { kingdom: 'animalia', group: 'reptile', activity: nocturnal ? 'nocturnal' : 'diurnal', diet, stratum: 'Forest floor, fallen logs, creek banks & canopy' };
  }
  if (ic === 'Amphibia') {
    return { kingdom: 'animalia', group: 'frog', activity: 'nocturnal', diet: 'Insectivore', stratum: 'Rainforest creeks, damp gullies & streamside foliage' };
  }
  const invDiet = ic === 'Arachnida' ? 'Insectivore / Predator' : ic === 'Mollusca' ? 'Detritivore / Fungivore' : /butterfly|bee|wasp|moth|beetle/.test(text) ? 'Pollinator / Herbivore' : 'Insectivore / Decomposer';
  const invStratum = ic === 'Mollusca' ? 'Damp rainforest leaf litter & mossy bark' : 'Rainforest understorey, flowers & canopy edges';
  return { kingdom: 'animalia', group: 'invertebrate', activity: 'diurnal', diet: invDiet, stratum: invStratum };
}

const remnantNameMap = new Map(REMNANTS.map((r) => [r.slug, r.name]));
const openPhotoHints: Record<string, { url: string; license_code: string; attribution: string; taxon_id: number }> = {};

if (fs.existsSync(atlasPath)) {
  const atlas = JSON.parse(fs.readFileSync(atlasPath, 'utf8')) as {
    remnant_occurrence_map: Record<string, string[]>;
    taxa: any[];
  };

  // First attach exact remnant occurrence slugs to ALL existing 219 curated species!
  for (const sp of byScientific.values()) {
    const occ = atlas.remnant_occurrence_map?.[sp.scientific_name.toLowerCase()];
    if (occ && occ.length > 0) {
      sp.remnant_slugs = Array.from(new Set([...(sp.remnant_slugs || []), ...occ]));
    }
  }

  let addedFromAtlas = 0;
  for (const t of atlas.taxa || []) {
    const sci = String(t.scientific_name || '').trim();
    const key = sci.toLowerCase();
    const existing = byScientific.get(key);

    if (t.open_photo?.url) {
      openPhotoHints[slugifySci(sci)] = {
        url: t.open_photo.url,
        license_code: t.open_photo.license_code,
        attribution: t.open_photo.attribution,
        taxon_id: Number(t.taxon_id),
      };
    }

    if (existing) {
      if (!existing.inat_taxon_id && t.taxon_id) existing.inat_taxon_id = Number(t.taxon_id);
      if (Array.isArray(t.remnant_slugs) && t.remnant_slugs.length > 0) {
        existing.remnant_slugs = Array.from(new Set([...(existing.remnant_slugs || []), ...t.remnant_slugs]));
      }
      // Upgrade status if curated entry was Least Concern but NSW BC Act lists it as Threatened
      if (
        existing.nsw_status === 'Least Concern' &&
        ['Vulnerable', 'Endangered', 'Critically Endangered'].includes(t.nsw_status)
      ) {
        existing.nsw_status = t.nsw_status;
        if (['Endangered', 'Critically Endangered'].includes(t.nsw_status)) {
          existing.is_sensitive_location = true;
        }
      }
      if (existing.epbc_status === 'Not Listed' && t.epbc_status && t.epbc_status !== 'Not Listed') {
        existing.epbc_status = t.epbc_status;
      }
      continue;
    }

    const slug = slugifySci(sci);
    if (!slug) continue;
    const commonName = t.common_name ? titleCaseName(t.common_name) : sci;
    const isThreatened = ['Vulnerable', 'Endangered', 'Critically Endangered'].includes(t.nsw_status) ||
      ['Vulnerable', 'Endangered', 'Critically Endangered'].includes(t.epbc_status);
    const effectiveNsw = t.nsw_status !== 'Least Concern' ? t.nsw_status : t.epbc_status !== 'Not Listed' ? t.epbc_status : 'Least Concern';
    const isSensitive = effectiveNsw === 'Endangered' || effectiveNsw === 'Critically Endangered';
    const remSlugs: string[] = Array.isArray(t.remnant_slugs) ? t.remnant_slugs : [];
    const remNames = remSlugs.map((s) => remnantNameMap.get(s)).filter(Boolean).slice(0, 5);
    const wherePhrase = isSensitive
      ? 'protected Big Scrub remnants across the Northern Rivers (exact localities withheld per NSW BioNet geoprivacy).'
      : remNames.length > 0
        ? `${remNames.join(', ')}${remSlugs.length > remNames.length ? ` and ${remSlugs.length - remNames.length} other Big Scrub reserves` : ''}.`
        : 'Big Scrub lowland subtropical rainforest remnants of North-East NSW.';

    const wikiClean = String(t.wikipedia_summary || '').trim();
    const isPlant = t.iconic_taxon_name === 'Plantae';

    if (isPlant) {
      const cls = classifyPlantGroup(t);
      const genus = sci.split(' ')[0].toLowerCase();
      const myrtleRisk: 'none' | 'low' | 'moderate' | 'high' | 'critical' =
        t.family !== 'Myrtaceae'
          ? 'none'
          : HIGH_MYRTLE_RUST_GENERA.has(genus)
            ? 'high'
            : genus === 'syzygium' || genus === 'backhousia' || genus === 'acmena'
              ? 'moderate'
              : 'low';
      const isBushFood = /\b(edible|bush food|bush tucker|plum|macadamia|finger lime|lilly pilly|tamarind|ginger|midyim|native raspberry|davidson)\b/i.test(
        `${commonName} ${wikiClean}`
      );
      const isKoala = genus === 'eucalyptus' && /\b(koala|red gum|tallowwood|swamp mahogany|grey gum|flooded gum)\b/i.test(`${commonName} ${wikiClean}`);

      const summary = wikiClean
        ? wikiClean.slice(0, 320) + (wikiClean.length > 320 ? '…' : '')
        : `${commonName} (${sci}) is a native Big Scrub ${cls.group.replace('_', ' ')} in the ${t.family} family documented across ${wherePhrase}`;

      const rec: SpeciesRecord = {
        slug,
        scientific_name: sci,
        common_name: commonName,
        alternate_names: [],
        kingdom: 'plantae',
        taxon_group: cls.group,
        family: t.family || 'Plantae',
        nsw_status: effectiveNsw,
        epbc_status: t.epbc_status || 'Not Listed',
        is_big_scrub_endemic: isThreatened && ['Proteaceae', 'Myrtaceae', 'Lauraceae', 'Rutaceae', 'Cunoniaceae', 'Sapindaceae', 'Euphorbiaceae'].includes(t.family),
        is_keystone: false,
        is_sensitive_location: isSensitive,
        summary,
        description_md: `### Big Scrub Occurrence & Ecology\n${wikiClean || `${commonName} (*${sci}*) is a native Northern Rivers species in the **${t.family}** family recorded in Research-Grade biodiversity surveys across ${wherePhrase}`}\n\n### Where Recorded in the Big Scrub\nDocumented across ${wherePhrase}\n\n### Regeneration Notes\nSource local Northern Rivers provenance tubestock where available. Use Canopy by Field to Forest to match ${cls.stratum} native plants to your exact Lot/DP landform, soil, and Myrtle Rust profile.`,
        identification_tips: `Native ${cls.group.replace('_', ' ')} in the ${t.family} family (${cls.stratum} stratum).${t.order ? ` Order: ${t.order}.` : ''}`,
        ecology_notes: `Recorded in ${Math.max(1, t.total_obs || 1)} verified Research-Grade observations across ${wherePhrase}`,
        seasonality: {},
        inat_taxon_id: Number(t.taxon_id) || undefined,
        data_tier: 'verified',
        consulting_bridge_slug: isKoala ? 'kpom' : isThreatened ? 'vmp' : undefined,
        flora: {
          stratum: cls.stratum,
          succession_stage: cls.group === 'herb_groundcover' || cls.group === 'shrub' ? 'pioneer' : 'secondary',
          landforms: ['sheltered_gully', 'mid_slope', 'forest_edge'],
          soils: ['krasnozem_basalt', 'chocolate_basalt', 'alluvial_loam'],
          aspects: ['east', 'south', 'north'],
          elev_min_m: 10,
          elev_max_m: 750,
          waterlogging: 'moderate',
          frost_tolerance: 'light',
          wind_tolerance: 'moderate',
          height_m: cls.heightM,
          width_m: Math.max(1, Math.round(cls.heightM * 0.45)),
          spacing_min_m: cls.spacing[0],
          spacing_max_m: cls.spacing[1],
          growth_rate: 'moderate',
          myrtle_rust_risk: myrtleRisk,
          is_koala_food_tree: isKoala,
          is_bush_food: isBushFood,
          propagation_notes: 'Grow from locally collected Northern Rivers provenance seed or cuttings where permitted.',
        },
        media: [],
        remnant_slugs: remSlugs,
      };
      byScientific.set(key, rec);
      addedFromAtlas++;
    } else {
      const fcls = classifyFaunaGroup(t);
      const summary = wikiClean
        ? wikiClean.slice(0, 320) + (wikiClean.length > 320 ? '…' : '')
        : `${commonName} (${sci}) is a native Big Scrub ${fcls.group} in the ${t.family} family recorded across ${wherePhrase}`;

      const habitatAdvice =
        fcls.kingdom === 'fungi'
          ? 'Retain fallen hardwood logs, coarse woody debris, and undisturbed rainforest leaf litter so native saprotrophic and mycorrhizal fungi can fruit across wet seasons.'
          : fcls.group === 'frog'
            ? 'Protect creek banks from livestock, maintain dense native riparian sedges and canopy shade, and avoid chemical runoff near wet gullies.'
            : fcls.group === 'bird'
              ? 'Plant multi-strata native fruiting trees, palms, and flowering eucalypts at 1.5–2 m canopy closure spacing to create stepping-stone corridors between Big Scrub remnants.'
              : 'Retain dead timber, hollow-bearing trees, dense native understorey shrubs, and weed-free rainforest buffers connecting creeks to neighbouring remnants.';

      const rec: SpeciesRecord = {
        slug,
        scientific_name: sci,
        common_name: commonName,
        alternate_names: [],
        kingdom: fcls.kingdom,
        taxon_group: fcls.group,
        family: t.family || (fcls.kingdom === 'fungi' ? 'Fungi' : 'Animalia'),
        nsw_status: effectiveNsw,
        epbc_status: t.epbc_status || 'Not Listed',
        is_big_scrub_endemic: false,
        is_keystone: false,
        is_sensitive_location: isSensitive,
        summary,
        description_md: `### Role in the Big Scrub Ecosystem\n${wikiClean || `${commonName} (*${sci}*) is a native ${fcls.group} (${t.family} family) recorded across ${wherePhrase}`}\n\n### Where Recorded in the Big Scrub\nDocumented across ${wherePhrase}\n\n### How Landowners Can Support This Species\n${habitatAdvice}`,
        identification_tips: `${t.family} family${t.order ? ` (${t.order})` : ''}. Activity: ${fcls.activity}. Guild: ${fcls.diet}.`,
        ecology_notes: `Documented across ${wherePhrase} Diet/guild: ${fcls.diet}.`,
        seasonality: {},
        inat_taxon_id: Number(t.taxon_id) || undefined,
        data_tier: 'verified',
        shop_bridge_slug: fcls.kingdom === 'fungi' ? 'mushrooms' : undefined,
        consulting_bridge_slug: isThreatened ? 'vmp' : undefined,
        fauna: {
          activity_pattern: fcls.activity,
          diet_guild: fcls.diet,
          habitat_stratum: fcls.stratum,
          landowner_habitat_advice: habitatAdvice,
        },
        media: [],
        remnant_slugs: remSlugs,
      };
      byScientific.set(key, rec);
      addedFromAtlas++;
    }
  }
  console.log(`📚 Merged ${addedFromAtlas} additional native Big Scrub species from 13-remnant atlas.`);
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
  open_photo_hints: openPhotoHints,
};

fs.writeFileSync(path.join(CACHE_DIR, 'canonical-dataset.json'), JSON.stringify(bundle, null, 2));
console.log('✅ Built canonical Big Scrub dataset:', bundle.counts);
