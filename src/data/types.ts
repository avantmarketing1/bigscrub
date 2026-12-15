export type Kingdom = 'plantae' | 'animalia' | 'fungi';

export type TaxonGroup =
  | 'tree'
  | 'shrub'
  | 'vine'
  | 'fern'
  | 'epiphyte_orchid'
  | 'palm'
  | 'herb_groundcover'
  | 'bird'
  | 'mammal'
  | 'reptile'
  | 'frog'
  | 'invertebrate'
  | 'fungus';

export type FloraStratum =
  | 'emergent'
  | 'canopy'
  | 'midstorey'
  | 'understorey'
  | 'groundcover'
  | 'vine'
  | 'epiphyte';

export interface FloraTraits {
  stratum: FloraStratum;
  succession_stage: 'pioneer' | 'secondary' | 'climax';
  landforms: string[];
  soils: string[];
  aspects: string[];
  elev_min_m: number;
  elev_max_m: number;
  waterlogging: string;
  frost_tolerance: string;
  wind_tolerance: string;
  height_m: number;
  width_m: number;
  spacing_min_m: number;
  spacing_max_m: number;
  growth_rate: string;
  myrtle_rust_risk: 'none' | 'low' | 'moderate' | 'high' | 'critical';
  is_koala_food_tree: boolean;
  is_bush_food: boolean;
  propagation_notes?: string;
  canopy_regen_slug?: string;
}

export interface FaunaTraits {
  activity_pattern: 'diurnal' | 'nocturnal' | 'crepuscular' | 'cathemeral';
  diet_guild: string;
  habitat_stratum: string;
  call_description?: string;
  audio_url?: string;
  landowner_habitat_advice: string;
}

export interface SpeciesMedia {
  id?: number;
  r2_key_thumb: string;
  r2_key_large: string;
  media_role: 'hero' | 'leaf' | 'flower' | 'fruit' | 'bark' | 'habitat' | 'juvenile';
  alt_text: string;
  photographer_name: string;
  license_code: string;
  license_url: string;
  source_platform: string;
  source_url: string;
  source_observation_id?: string;
  qa_status: 'approved' | 'pending' | 'rejected';
  sort_order: number;
  width_px?: number;
  height_px?: number;
}

export interface SpeciesRelationship {
  target_slug: string;
  target_common_name: string;
  target_scientific_name: string;
  target_group: TaxonGroup;
  relationship_type:
    | 'feeds_on'
    | 'disperses_seeds_of'
    | 'pollinates'
    | 'larval_host'
    | 'roosts_or_nests_in'
    | 'strangles_host';
  direction: 'outgoing' | 'incoming';
  notes?: string;
}

export interface SpeciesRecord {
  id?: number;
  slug: string;
  scientific_name: string;
  common_name: string;
  alternate_names: string[];
  kingdom: Kingdom;
  taxon_group: TaxonGroup;
  family: string;
  nsw_status: string;
  epbc_status: string;
  is_big_scrub_endemic: boolean;
  is_keystone: boolean;
  is_sensitive_location: boolean;
  summary: string;
  description_md: string;
  identification_tips?: string;
  ecology_notes?: string;
  cultural_or_bushfood_notes?: string;
  seasonality: Record<string, number[]>;
  ala_guid?: string;
  bionet_code?: string;
  inat_taxon_id?: number;
  data_tier: 'gold_regen' | 'verified' | 'draft';
  shop_bridge_slug?: string;
  consulting_bridge_slug?: string;
  flora?: FloraTraits;
  fauna?: FaunaTraits;
  media: SpeciesMedia[];
  relationships?: SpeciesRelationship[];
  remnant_slugs?: string[];
}

export interface RemnantRecord {
  slug: string;
  name: string;
  suburb: string;
  lga: string;
  area_ha: number;
  public_access: 'open' | 'restricted' | 'private_viewpoint';
  lat: number;
  lng: number;
  managing_agency: string;
  summary: string;
  visitor_guide_md: string;
  facilities: string[];
  best_seasons: string;
  hero_r2_key?: string;
  featured_species_slugs: string[];
}

export interface TrailRecord {
  slug: string;
  remnant_slug: string;
  name: string;
  distance_km: number;
  duration_min: number;
  elevation_gain_m: number;
  grade: 'Grade 1' | 'Grade 2' | 'Grade 3' | 'Grade 4';
  loop_type: 'loop' | 'out_and_back' | 'one_way';
  accessible: boolean;
  dogs_allowed: boolean;
  trailhead_lat: number;
  trailhead_lng: number;
  geojson_path: string;
  gpx_path: string;
  description_md: string;
  highlights: string[];
  current_alert_level: 'open' | 'caution' | 'closed';
  current_alert_text?: string;
  coordinates: [number, number][]; // [lng, lat] for GeoJSON & GPX generation
}

export const TAXON_GROUP_LABELS: Record<TaxonGroup, string> = {
  tree: 'Rainforest Trees',
  shrub: 'Shrubs & Small Trees',
  vine: 'Vines & Climbers',
  fern: 'Ferns & Tree Ferns',
  epiphyte_orchid: 'Orchids & Epiphytes',
  palm: 'Native Palms',
  herb_groundcover: 'Herbs & Groundcovers',
  bird: 'Birds',
  mammal: 'Mammals',
  reptile: 'Reptiles',
  frog: 'Frogs & Amphibians',
  invertebrate: 'Invertebrates',
  fungus: 'Rainforest Fungi',
};
