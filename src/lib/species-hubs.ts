import type { CatalogSnapshot } from './catalog';
import { speciesThumbUrl } from './catalog';
import type { CompactSpeciesCard, RemnantOption } from '../components/SpeciesDirectory';
import type { FloraStratum, Kingdom, SpeciesRecord, TaxonGroup } from '../data/types';

export interface SpeciesHubConfig {
  slug: string;
  canonicalPath: string;
  eyebrow: string;
  title: string;
  seoTitle: string;
  description: string;
  intro: string;
  heroImage: string;
  heroAlt: string;
  bannerVariant?: 'canopy' | 'consulting-vmp' | 'consulting-kpom' | 'shop-macadamia' | 'shop-mushrooms';
  filters: {
    kingdom?: Kingdom | '';
    group?: TaxonGroup | '';
    family?: string;
    remnant?: string;
    stratum?: FloraStratum | '';
    letter?: string;
    threatenedOnly?: boolean;
    bushFoodOnly?: boolean;
    koalaOnly?: boolean;
  };
}

export const KINGDOM_SLUG_MAP: Record<string, Kingdom> = {
  plants: 'plantae',
  animals: 'animalia',
  fungi: 'fungi',
};

export const KINGDOM_TO_SLUG: Record<Kingdom, string> = {
  plantae: 'plants',
  animalia: 'animals',
  fungi: 'fungi',
};

export const GROUP_SLUG_MAP: Record<string, TaxonGroup> = {
  trees: 'tree',
  shrubs: 'shrub',
  vines: 'vine',
  ferns: 'fern',
  orchids: 'epiphyte_orchid',
  palms: 'palm',
  groundcovers: 'herb_groundcover',
  birds: 'bird',
  mammals: 'mammal',
  reptiles: 'reptile',
  frogs: 'frog',
  invertebrates: 'invertebrate',
};

export const GROUP_TO_SLUG: Record<TaxonGroup, string> = {
  tree: 'trees',
  shrub: 'shrubs',
  vine: 'vines',
  fern: 'ferns',
  epiphyte_orchid: 'orchids',
  palm: 'palms',
  herb_groundcover: 'groundcovers',
  bird: 'birds',
  mammal: 'mammals',
  reptile: 'reptiles',
  frog: 'frogs',
  invertebrate: 'invertebrates',
  fungus: 'fungi',
};

export const STRATUM_META: Record<
  FloraStratum,
  { label: string; title: string; intro: string }
> = {
  emergent: {
    label: 'Emergent Trees',
    title: 'Emergent Canopy Giants of the Big Scrub',
    intro:
      'Towering 35–55 m rainforest emergents—Strangler Figs, Hoop Pines, Red Cedars, and Booyongs—that punch above the main Big Scrub canopy and anchor fruit-dove corridors.',
  },
  canopy: {
    label: 'Canopy Trees',
    title: 'Big Scrub Rainforest Canopy Trees',
    intro:
      'Primary structural canopy trees forming the shaded, humid ceiling of North-East NSW lowland subtropical rainforest across krasnozem basalt soils and alluvial creeks.',
  },
  midstorey: {
    label: 'Midstorey Flora',
    title: 'Big Scrub Midstorey Trees & Palms',
    intro:
      'Shade-tolerant midstorey trees, Bangalow and Cabbage Tree Palms, and fruiting sub-canopy flora vital for bowerbirds, fruit-doves, and microbats.',
  },
  understorey: {
    label: 'Understorey Shrubs & Small Trees',
    title: 'Big Scrub Rainforest Understorey Flora',
    intro:
      'Sheltered understorey shrubs, tree ferns, and small rainforest trees providing dense nesting habitat for fairy-wrens, scrubwrens, and pademelons.',
  },
  groundcover: {
    label: 'Groundcovers, Ferns & Sedges',
    title: 'Big Scrub Forest Floor Groundcovers & Sedges',
    intro:
      'Native rainforest ferns, creek-stabilising sedges, native gingers, and lush groundcovers that protect basalt soils from erosion and suppress weeds.',
  },
  vine: {
    label: 'Rainforest Vines & Climbers',
    title: 'Big Scrub Native Vines & Climbers',
    intro:
      'Woody lianas, Kangaroo Vines, and specialist larval host vines (including the Richmond Birdwing Vine) linking forest floor to canopy.',
  },
  epiphyte: {
    label: 'Epiphytes & Rainforest Orchids',
    title: 'Big Scrub Epiphytes, Orchids & Elkhorns',
    intro:
      'Tree-dwelling native orchids, Bird’s Nest Ferns, and Staghorns thriving high in humid mossy forks of Big Scrub rainforest giants.',
  },
};

export function familyToSlug(family: string): string {
  return family
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildCompactDirectoryData(catalog: CatalogSnapshot): {
  items: CompactSpeciesCard[];
  remnants: RemnantOption[];
} {
  const items: CompactSpeciesCard[] = catalog.species.map((sp) => ({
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
    is_koala_food_tree: sp.flora?.is_koala_food_tree,
    is_bush_food: sp.flora?.is_bush_food,
    myrtle_rust_risk: sp.flora?.myrtle_rust_risk,
    remnant_slugs: sp.is_sensitive_location ? [] : sp.remnant_slugs || [],
    thumb_url: speciesThumbUrl(sp),
    photographer_name: sp.media?.[0]?.photographer_name || null,
    license_code: sp.media?.[0]?.license_code || null,
  }));

  const remnants: RemnantOption[] = catalog.remnants.map((r) => ({
    slug: r.slug,
    name: r.name,
    suburb: r.suburb,
    species_count: items.filter((sp) => (sp.remnant_slugs || []).includes(r.slug)).length,
  }));

  return { items, remnants };
}

export function filterSpeciesByHub(species: SpeciesRecord[], filters: SpeciesHubConfig['filters']): SpeciesRecord[] {
  return species.filter((sp) => {
    if (filters.kingdom && sp.kingdom !== filters.kingdom) return false;
    if (filters.group && sp.taxon_group !== filters.group) return false;
    if (filters.family && sp.family.toLowerCase() !== filters.family.toLowerCase()) return false;
    if (filters.remnant) {
      if (sp.is_sensitive_location) return false;
      if (!(sp.remnant_slugs || []).includes(filters.remnant)) return false;
    }
    if (filters.stratum && sp.flora?.stratum !== filters.stratum) return false;
    if (filters.letter && !sp.common_name.trim().toUpperCase().startsWith(filters.letter.toUpperCase())) return false;
    if (filters.threatenedOnly && !['Vulnerable', 'Endangered', 'Critically Endangered'].includes(sp.nsw_status)) return false;
    if (filters.bushFoodOnly && !sp.flora?.is_bush_food) return false;
    if (filters.koalaOnly && !sp.flora?.is_koala_food_tree) return false;
    return true;
  });
}

export function getTopLevelSpeciesHubs(catalog: CatalogSnapshot): SpeciesHubConfig[] {
  const count = (filters: SpeciesHubConfig['filters']) => filterSpeciesByHub(catalog.species, filters).length;

  return [
    // Kingdoms
    {
      slug: 'plants',
      canonicalPath: '/species/plants',
      eyebrow: 'Big Scrub Flora Archive · Northern Rivers NSW',
      title: 'Big Scrub Native Plants',
      seoTitle: `Big Scrub Native Plants (${count({ kingdom: 'plantae' })} Rainforest Trees, Vines, Ferns & Orchids)`,
      description: `Explore ${count({ kingdom: 'plantae' })} verified native plants of North-East NSW's Big Scrub Rainforest—trees, shrubs, vines, ferns, palms, orchids, and Canopy regeneration guides.`,
      intro: `Browse all ${count({ kingdom: 'plantae' })} peer-verified native plant species of the Big Scrub Lowland Subtropical Rainforest, complete with stratum, Myrtle Rust ratings, bush food uses, and reserve records.`,
      heroImage: '/hero-species.webp',
      heroAlt: 'Emerald foliage and rainforest trees of the Big Scrub in North-East NSW',
      bannerVariant: 'canopy',
      filters: { kingdom: 'plantae' },
    },
    {
      slug: 'animals',
      canonicalPath: '/species/animals',
      eyebrow: 'Big Scrub Wildlife Archive · Northern Rivers NSW',
      title: 'Big Scrub Native Animals',
      seoTitle: `Big Scrub Native Animals (${count({ kingdom: 'animalia' })} Birds, Mammals, Frogs, Reptiles & Invertebrates)`,
      description: `Discover ${count({ kingdom: 'animalia' })} verified native wildlife species recorded across the 13 Big Scrub rainforest remnants—fruit-doves, koalas, gliders, frogs, reptiles, and butterflies.`,
      intro: `Explore ${count({ kingdom: 'animalia' })} native wildlife species documented across North-East NSW's Big Scrub remnants, from Wompoo Fruit-Doves and Albert's Lyrebirds to Richmond Birdwing Butterflies and Platypus.`,
      heroImage: '/hero-sightings.webp',
      heroAlt: 'Subtropical rainforest wildlife habitat in the Big Scrub NSW',
      bannerVariant: 'canopy',
      filters: { kingdom: 'animalia' },
    },
    {
      slug: 'fungi',
      canonicalPath: '/species/fungi',
      eyebrow: 'Big Scrub Mycology Archive · Northern Rivers NSW',
      title: 'Big Scrub Rainforest Fungi & Mushrooms',
      seoTitle: `Big Scrub Rainforest Fungi & Mushrooms (${count({ kingdom: 'fungi' })} Local Northern Rivers Species)`,
      description: `Field guide to ${count({ kingdom: 'fungi' })} local Northern Rivers and Big Scrub rainforest mushrooms—bioluminescent porecaps, Turkey Tail, Native Reishi, Wood Ears, Chanterelles, Coral Fungi, and Boletes.`,
      intro: `Discover ${count({ kingdom: 'fungi' })} native and locally documented Northern Rivers rainforest fungi, including bioluminescent Mycena and Luminous Porecaps, Turkey Tail, Native Reishi, Wood Ears, Australian Chanterelles, and rainforest boletes.`,
      heroImage: '/hero-species.webp',
      heroAlt: 'Damp mossy forest floor and rainforest fungi habitat in the Big Scrub NSW',
      bannerVariant: 'shop-mushrooms',
      filters: { kingdom: 'fungi' },
    },
    // Taxon Groups
    {
      slug: 'trees',
      canonicalPath: '/species/trees',
      eyebrow: 'Big Scrub Flora · Trees',
      title: 'Big Scrub Native Rainforest Trees',
      seoTitle: `Big Scrub Native Trees (${count({ group: 'tree' })} Subtropical Rainforest & Canopy Species)`,
      description: `Comprehensive guide to ${count({ group: 'tree' })} native Big Scrub trees—Strangler Figs, Booyongs, Red Cedar, Blue Quandong, Macadamia, and pioneer regeneration species.`,
      intro: `Explore ${count({ group: 'tree' })} native rainforest and wet-sclerophyll trees of the Big Scrub with mature heights, planting spacing, Myrtle Rust risk, and Canopy regeneration data.`,
      heroImage: '/hero-regeneration.webp',
      heroAlt: 'Big Scrub subtropical rainforest tree canopy',
      bannerVariant: 'canopy',
      filters: { group: 'tree' },
    },
    {
      slug: 'shrubs',
      canonicalPath: '/species/shrubs',
      eyebrow: 'Big Scrub Flora · Shrubs',
      title: 'Big Scrub Native Rainforest Shrubs',
      seoTitle: `Big Scrub Native Shrubs (${count({ group: 'shrub' })} Understorey Species · NSW)`,
      description: `Browse ${count({ group: 'shrub' })} native understorey shrubs of North-East NSW's Big Scrub Rainforest for wildlife shelter and multi-strata regeneration.`,
      intro: `Native understorey shrubs create dense shelter for small rainforest birds, reptiles, and pademelons while shading out pasture weeds along regenerating forest edges.`,
      heroImage: '/hero-species.webp',
      heroAlt: 'Lush rainforest understorey shrubs in Northern Rivers NSW',
      bannerVariant: 'canopy',
      filters: { group: 'shrub' },
    },
    {
      slug: 'vines',
      canonicalPath: '/species/vines',
      eyebrow: 'Big Scrub Flora · Vines & Climbers',
      title: 'Big Scrub Native Vines & Climbers',
      seoTitle: `Big Scrub Native Vines & Climbers (${count({ group: 'vine' })} Rainforest Lianas & Host Vines)`,
      description: `Guide to ${count({ group: 'vine' })} native Big Scrub rainforest vines including the endangered Richmond Birdwing Vine, Kangaroo Vine, and native passionflowers.`,
      intro: `Woody lianas and climbing vines weave the Big Scrub's strata together, providing vital fruit for bowerbirds and exclusive larval host leaves for butterflies like the Richmond Birdwing.`,
      heroImage: '/hero-species.webp',
      heroAlt: 'Subtropical rainforest vines climbing emergent trunks',
      bannerVariant: 'canopy',
      filters: { group: 'vine' },
    },
    {
      slug: 'ferns',
      canonicalPath: '/species/ferns',
      eyebrow: 'Big Scrub Flora · Ferns',
      title: 'Big Scrub Rainforest Ferns',
      seoTitle: `Big Scrub Rainforest Ferns (${count({ group: 'fern' })} Tree Ferns, Ground Ferns & Epiphytes)`,
      description: `Identify ${count({ group: 'fern' })} native ferns of North-East NSW's Big Scrub—Tree Ferns, Bird's Nest Ferns, Maidenhair, and creek-bank fern communities.`,
      intro: `Ancient Gondwanan lineages thrive in the cool shaded gullies of the Big Scrub, from towering Rough Tree Ferns to delicate filmy ferns beside basalt waterfalls.`,
      heroImage: '/hero-species.webp',
      heroAlt: 'Rainforest ferns along a shaded Big Scrub creek',
      bannerVariant: 'canopy',
      filters: { group: 'fern' },
    },
    {
      slug: 'orchids',
      canonicalPath: '/species/orchids',
      eyebrow: 'Big Scrub Flora · Orchids & Epiphytes',
      title: 'Big Scrub Native Orchids & Epiphytes',
      seoTitle: `Big Scrub Native Orchids & Epiphytes (${count({ group: 'epiphyte_orchid' })} NSW Rainforest Species)`,
      description: `Explore ${count({ group: 'epiphyte_orchid' })} native orchids, King Orchids, Elkhorns, and tree-dwelling epiphytes of North-East NSW's Big Scrub Rainforest.`,
      intro: `Discover ${count({ group: 'epiphyte_orchid' })} native epiphytic orchids and canopy garden plants clinging to mossy limbs high above the Big Scrub forest floor.`,
      heroImage: '/hero-species.webp',
      heroAlt: 'Rainforest epiphytes and orchids on mossy branches',
      bannerVariant: 'canopy',
      filters: { group: 'epiphyte_orchid' },
    },
    {
      slug: 'palms',
      canonicalPath: '/species/palms',
      eyebrow: 'Big Scrub Flora · Palms',
      title: 'Big Scrub Native Palms',
      seoTitle: `Big Scrub Native Palms (${count({ group: 'palm' })} Northern Rivers Rainforest Palms)`,
      description: `Guide to ${count({ group: 'palm' })} native Big Scrub palms including Bangalow Palm, Walking Stick Palm, and Cabbage Tree Palm.`,
      intro: `Native palms give the Big Scrub its unmistakable subtropical silhouette while supplying winter fruit for Topknot Pigeons, Wompoo Fruit-Doves, and Regent Bowerbirds.`,
      heroImage: '/hero-bigscrub.webp',
      heroAlt: 'Bangalow palms in the Big Scrub rainforest',
      bannerVariant: 'canopy',
      filters: { group: 'palm' },
    },
    {
      slug: 'groundcovers',
      canonicalPath: '/species/groundcovers',
      eyebrow: 'Big Scrub Flora · Groundcovers & Herbs',
      title: 'Big Scrub Native Groundcovers, Sedges & Herbs',
      seoTitle: `Big Scrub Groundcovers, Sedges & Herbs (${count({ group: 'herb_groundcover' })} Native Species)`,
      description: `Browse ${count({ group: 'herb_groundcover' })} native groundcovers, creek-stabilising sedges, native gingers, and forest-floor herbs of the Big Scrub.`,
      intro: `Forest-floor herbs, sedges, and native gingers stabilise riparian banks, hold soil moisture, and suppress exotic grass invasion in young Big Scrub plantings.`,
      heroImage: '/hero-species.webp',
      heroAlt: 'Rainforest floor herbs and native sedges',
      bannerVariant: 'canopy',
      filters: { group: 'herb_groundcover' },
    },
    {
      slug: 'birds',
      canonicalPath: '/species/birds',
      eyebrow: 'Big Scrub Wildlife · Birds',
      title: 'Birds of the Big Scrub Rainforest',
      seoTitle: `Birds of the Big Scrub Rainforest (${count({ group: 'bird' })} Native Northern Rivers Bird Species)`,
      description: `Complete visual guide to ${count({ group: 'bird' })} native birds recorded in Big Scrub reserves—Wompoo Fruit-Dove, Regent Bowerbird, Albert's Lyrebird, Paradise Riflebird, and Sooty Owl.`,
      intro: `Explore ${count({ group: 'bird' })} verified native bird species recorded across the 13 Big Scrub remnants, including keystone seed-dispersing fruit-doves, bowerbirds, pittas, and hollow-nesting owls.`,
      heroImage: '/hero-sightings.webp',
      heroAlt: 'Subtropical rainforest bird habitat in North-East NSW',
      bannerVariant: 'canopy',
      filters: { group: 'bird' },
    },
    {
      slug: 'mammals',
      canonicalPath: '/species/mammals',
      eyebrow: 'Big Scrub Wildlife · Mammals',
      title: 'Mammals of the Big Scrub Rainforest',
      seoTitle: `Mammals of the Big Scrub Rainforest (${count({ group: 'mammal' })} Native Northern Rivers Species)`,
      description: `Discover ${count({ group: 'mammal' })} native mammals of the Big Scrub—Koalas, Platypus, Pademelons, Spotted-tailed Quolls, Gliders, and Grey-headed Flying-Foxes.`,
      intro: `From nocturnal Yellow-bellied Gliders and Grey-headed Flying-Foxes to creek-dwelling Platypus and forest-floor Red-legged Pademelons, explore ${count({ group: 'mammal' })} native mammals of the Big Scrub.`,
      heroImage: '/hero-sightings.webp',
      heroAlt: 'Big Scrub rainforest mammal habitat',
      bannerVariant: 'consulting-kpom',
      filters: { group: 'mammal' },
    },
    {
      slug: 'reptiles',
      canonicalPath: '/species/reptiles',
      eyebrow: 'Big Scrub Wildlife · Reptiles',
      title: 'Reptiles of the Big Scrub Rainforest',
      seoTitle: `Reptiles of the Big Scrub Rainforest (${count({ group: 'reptile' })} Snakes, Skinks, Geckos & Dragons)`,
      description: `Field guide to ${count({ group: 'reptile' })} native reptiles of North-East NSW's Big Scrub—Land Mullets, Leaf-tailed Geckos, Carpet Pythons, and Water Dragons.`,
      intro: `Identify ${count({ group: 'reptile' })} native rainforest reptiles recorded across Big Scrub remnants, from the giant glossy Land Mullet skink to camouflaged Southern Leaf-tailed Geckos.`,
      heroImage: '/hero-sightings.webp',
      heroAlt: 'Rainforest fallen logs and basking reptile habitat',
      bannerVariant: 'canopy',
      filters: { group: 'reptile' },
    },
    {
      slug: 'frogs',
      canonicalPath: '/species/frogs',
      eyebrow: 'Big Scrub Wildlife · Frogs',
      title: 'Frogs of the Big Scrub Rainforest',
      seoTitle: `Frogs of the Big Scrub Rainforest (${count({ group: 'frog' })} Native Northern Rivers Amphibians)`,
      description: `Explore ${count({ group: 'frog' })} native Big Scrub frogs including Fleay's Barred Frog, Red-eyed Tree Frog, Pouched Frog, and Giant Barred Frog.`,
      intro: `Clean, shaded rainforest creeks and mossy basalt gullies support ${count({ group: 'frog' })} native amphibian species—including some of Australia's rarest Gondwanan frogs.`,
      heroImage: '/hero-trails.webp',
      heroAlt: 'Clear subtropical rainforest creek frog habitat in Northern NSW',
      bannerVariant: 'canopy',
      filters: { group: 'frog' },
    },
    {
      slug: 'invertebrates',
      canonicalPath: '/species/invertebrates',
      eyebrow: 'Big Scrub Wildlife · Invertebrates',
      title: 'Invertebrates of the Big Scrub Rainforest',
      seoTitle: `Big Scrub Butterflies, Beetles, Spiders & Snails (${count({ group: 'invertebrate' })} Native Species)`,
      description: `Discover ${count({ group: 'invertebrate' })} native Big Scrub invertebrates—Richmond Birdwing Butterfly, Native Stingless Bees, rainforest spiders, beetles, and semi-slugs.`,
      intro: `Pollinators, leaf-litter recyclers, and iridescent rainforest jewels: explore ${count({ group: 'invertebrate' })} verified native insects, spiders, and terrestrial snails of the Big Scrub.`,
      heroImage: '/hero-species.webp',
      heroAlt: 'Big Scrub subtropical rainforest foliage and pollinator habitat',
      bannerVariant: 'canopy',
      filters: { group: 'invertebrate' },
    },
    // High-value Trait Hubs
    {
      slug: 'bush-food',
      canonicalPath: '/species/bush-food',
      eyebrow: 'Bundjalung Country · Native Bush Foods',
      title: 'Big Scrub Native Bush Food Plants',
      seoTitle: `Big Scrub Native Bush Food Plants (${count({ bushFoodOnly: true })} Edible Rainforest Species)`,
      description: `Guide to ${count({ bushFoodOnly: true })} edible native Big Scrub bush food plants—Macadamia, Davidson's Plum, Finger Lime, Native Tamarind, Midyim Berry, and Native Ginger.`,
      intro: `The Big Scrub is the evolutionary homeland of the world's Macadamia nut alongside Davidson's Plum, Finger Lime, Native Tamarind, and Lilly Pilly. Explore ${count({ bushFoodOnly: true })} native bush food species.`,
      heroImage: '/hero-regeneration.webp',
      heroAlt: 'Subtropical rainforest native bush food flora in Northern Rivers NSW',
      bannerVariant: 'shop-macadamia',
      filters: { bushFoodOnly: true },
    },
    {
      slug: 'koala-trees',
      canonicalPath: '/species/koala-trees',
      eyebrow: 'Northern Rivers Koala Corridors · Lismore & Byron',
      title: 'Primary Koala Food Trees of the Big Scrub',
      seoTitle: `Big Scrub & Northern Rivers Koala Food Trees (${count({ koalaOnly: true })} Primary Browse Species)`,
      description: `Identify primary Koala food trees fringing the Big Scrub in Lismore, Byron, and Ballina—Forest Red Gum, Tallowwood, Swamp Mahogany, and Small-fruited Grey Gum.`,
      intro: `Eucalypt margins surrounding Big Scrub basalt plateaus support nationally significant Northern Rivers Koala populations. Explore primary browse trees and KPoM planting requirements.`,
      heroImage: '/hero-importance.webp',
      heroAlt: 'Northern Rivers eucalypt and rainforest transition koala habitat',
      bannerVariant: 'consulting-kpom',
      filters: { koalaOnly: true },
    },
  ];
}

export function buildCollectionJsonLd(
  title: string,
  description: string,
  canonicalPath: string,
  matchedSpecies: SpeciesRecord[],
  extraBreadcrumbs: Array<{ name: string; path: string }> = []
) {
  const origin = 'https://bigscrub.com.au';
  const fullUrl = `${origin}${canonicalPath}`;

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: title,
      description,
      url: fullUrl,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: matchedSpecies.length,
        itemListElement: matchedSpecies.slice(0, 50).map((sp, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `${origin}/species/${sp.slug}`,
          name: `${sp.common_name} (${sp.scientific_name})`,
        })),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
        { '@type': 'ListItem', position: 2, name: 'Species Database', item: `${origin}/species` },
        ...extraBreadcrumbs.map((b, idx) => ({
          '@type': 'ListItem',
          position: idx + 3,
          name: b.name,
          item: `${origin}${b.path}`,
        })),
        {
          '@type': 'ListItem',
          position: extraBreadcrumbs.length + 3,
          name: title,
          item: fullUrl,
        },
      ],
    },
  ];
}
