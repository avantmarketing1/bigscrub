-- Big Scrub Rainforest Showcase (bigscrub.com.au)
-- Migration 0001: Core Species, Flora/Fauna Traits, Verified Media, Food Web, Remnants, Trails, Sightings, Leads, Attribution & FTS5

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS species (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  scientific_name TEXT NOT NULL UNIQUE,
  common_name TEXT NOT NULL,
  alternate_names_json TEXT NOT NULL DEFAULT '[]',
  kingdom TEXT NOT NULL CHECK (kingdom IN ('plantae', 'animalia', 'fungi')),
  taxon_group TEXT NOT NULL CHECK (taxon_group IN (
    'tree', 'shrub', 'vine', 'fern', 'epiphyte_orchid', 'palm', 'herb_groundcover',
    'bird', 'mammal', 'reptile', 'frog', 'invertebrate', 'fungus'
  )),
  family TEXT NOT NULL,
  nsw_status TEXT NOT NULL DEFAULT 'Least Concern',
  epbc_status TEXT NOT NULL DEFAULT 'Not Listed',
  is_big_scrub_endemic INTEGER NOT NULL DEFAULT 0,
  is_keystone INTEGER NOT NULL DEFAULT 0,
  is_sensitive_location INTEGER NOT NULL DEFAULT 0,
  summary TEXT NOT NULL,
  description_md TEXT NOT NULL,
  identification_tips TEXT,
  ecology_notes TEXT,
  cultural_or_bushfood_notes TEXT,
  seasonality_json TEXT NOT NULL DEFAULT '{}',
  ala_guid TEXT,
  bionet_code TEXT,
  inat_taxon_id INTEGER,
  data_tier TEXT NOT NULL DEFAULT 'verified' CHECK (data_tier IN ('gold_regen', 'verified', 'draft')),
  shop_bridge_slug TEXT,
  consulting_bridge_slug TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_species_group_status ON species(taxon_group, nsw_status);
CREATE INDEX IF NOT EXISTS idx_species_kingdom_name ON species(kingdom, common_name);
CREATE INDEX IF NOT EXISTS idx_species_keystone ON species(is_keystone);
CREATE INDEX IF NOT EXISTS idx_species_status ON species(nsw_status);

CREATE TABLE IF NOT EXISTS species_flora_traits (
  species_id INTEGER PRIMARY KEY REFERENCES species(id) ON DELETE CASCADE,
  stratum TEXT CHECK (stratum IN ('emergent', 'canopy', 'midstorey', 'understorey', 'groundcover', 'vine', 'epiphyte')),
  succession_stage TEXT CHECK (succession_stage IN ('pioneer', 'secondary', 'climax')),
  landforms_json TEXT NOT NULL DEFAULT '[]',
  soils_json TEXT NOT NULL DEFAULT '[]',
  aspects_json TEXT NOT NULL DEFAULT '[]',
  elev_min_m INTEGER DEFAULT 0,
  elev_max_m INTEGER DEFAULT 900,
  waterlogging TEXT,
  frost_tolerance TEXT,
  wind_tolerance TEXT,
  height_m REAL,
  width_m REAL,
  spacing_min_m REAL,
  spacing_max_m REAL,
  growth_rate TEXT,
  myrtle_rust_risk TEXT NOT NULL DEFAULT 'none',
  is_koala_food_tree INTEGER NOT NULL DEFAULT 0,
  is_bush_food INTEGER NOT NULL DEFAULT 0,
  propagation_notes TEXT,
  canopy_regen_slug TEXT
);

CREATE INDEX IF NOT EXISTS idx_flora_stratum ON species_flora_traits(stratum, succession_stage);
CREATE INDEX IF NOT EXISTS idx_flora_myrtle ON species_flora_traits(myrtle_rust_risk);
CREATE INDEX IF NOT EXISTS idx_flora_koala ON species_flora_traits(is_koala_food_tree);
CREATE INDEX IF NOT EXISTS idx_flora_bushfood ON species_flora_traits(is_bush_food);

CREATE TABLE IF NOT EXISTS species_fauna_traits (
  species_id INTEGER PRIMARY KEY REFERENCES species(id) ON DELETE CASCADE,
  activity_pattern TEXT CHECK (activity_pattern IN ('diurnal', 'nocturnal', 'crepuscular', 'cathemeral')),
  diet_guild TEXT,
  habitat_stratum TEXT,
  call_description TEXT,
  audio_url TEXT,
  landowner_habitat_advice TEXT
);

CREATE TABLE IF NOT EXISTS species_media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  species_id INTEGER NOT NULL REFERENCES species(id) ON DELETE CASCADE,
  r2_key_thumb TEXT NOT NULL,
  r2_key_large TEXT NOT NULL,
  media_role TEXT NOT NULL DEFAULT 'hero' CHECK (media_role IN ('hero', 'leaf', 'flower', 'fruit', 'bark', 'habitat', 'juvenile')),
  alt_text TEXT NOT NULL,
  photographer_name TEXT NOT NULL,
  license_code TEXT NOT NULL,
  license_url TEXT NOT NULL,
  source_platform TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_observation_id TEXT,
  qa_status TEXT NOT NULL DEFAULT 'approved' CHECK (qa_status IN ('approved', 'pending', 'rejected')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  width_px INTEGER,
  height_px INTEGER
);

CREATE INDEX IF NOT EXISTS idx_media_species_approved ON species_media(species_id, qa_status, sort_order);

CREATE TABLE IF NOT EXISTS species_relationships (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_species_id INTEGER NOT NULL REFERENCES species(id) ON DELETE CASCADE,
  target_species_id INTEGER NOT NULL REFERENCES species(id) ON DELETE CASCADE,
  relationship_type TEXT NOT NULL CHECK (relationship_type IN (
    'feeds_on', 'disperses_seeds_of', 'pollinates', 'larval_host', 'roosts_or_nests_in', 'strangles_host'
  )),
  notes TEXT,
  UNIQUE(source_species_id, target_species_id, relationship_type)
);

CREATE INDEX IF NOT EXISTS idx_rel_source ON species_relationships(source_species_id);
CREATE INDEX IF NOT EXISTS idx_rel_target ON species_relationships(target_species_id);

CREATE TABLE IF NOT EXISTS remnants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  suburb TEXT NOT NULL,
  lga TEXT NOT NULL,
  area_ha REAL,
  public_access TEXT NOT NULL CHECK (public_access IN ('open', 'restricted', 'private_viewpoint')),
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  managing_agency TEXT,
  summary TEXT NOT NULL,
  visitor_guide_md TEXT NOT NULL,
  facilities_json TEXT NOT NULL DEFAULT '[]',
  best_seasons TEXT,
  hero_r2_key TEXT
);

CREATE TABLE IF NOT EXISTS trails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  remnant_id INTEGER REFERENCES remnants(id) ON DELETE SET NULL,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  distance_km REAL NOT NULL,
  duration_min INTEGER NOT NULL,
  elevation_gain_m INTEGER NOT NULL DEFAULT 0,
  grade TEXT NOT NULL CHECK (grade IN ('Grade 1', 'Grade 2', 'Grade 3', 'Grade 4')),
  loop_type TEXT CHECK (loop_type IN ('loop', 'out_and_back', 'one_way')),
  accessible INTEGER NOT NULL DEFAULT 0,
  dogs_allowed INTEGER NOT NULL DEFAULT 0,
  trailhead_lat REAL NOT NULL,
  trailhead_lng REAL NOT NULL,
  geojson_path TEXT,
  gpx_path TEXT,
  description_md TEXT NOT NULL,
  highlights_json TEXT NOT NULL DEFAULT '[]',
  current_alert_level TEXT NOT NULL DEFAULT 'open' CHECK (current_alert_level IN ('open', 'caution', 'closed')),
  current_alert_text TEXT,
  alert_updated_at TEXT
);

CREATE TABLE IF NOT EXISTS remnant_species (
  remnant_id INTEGER NOT NULL REFERENCES remnants(id) ON DELETE CASCADE,
  species_id INTEGER NOT NULL REFERENCES species(id) ON DELETE CASCADE,
  abundance TEXT NOT NULL DEFAULT 'present',
  PRIMARY KEY (remnant_id, species_id)
);

CREATE TABLE IF NOT EXISTS sightings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  species_id INTEGER REFERENCES species(id) ON DELETE SET NULL,
  species_name_free TEXT,
  remnant_id INTEGER REFERENCES remnants(id) ON DELETE SET NULL,
  suburb_or_area TEXT,
  observer_name TEXT NOT NULL,
  observed_on TEXT NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sightings_status ON sightings(status, observed_on DESC);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  first_name TEXT,
  postcode TEXT,
  landowner_type TEXT,
  lead_magnet TEXT NOT NULL,
  source_path TEXT,
  synced_to_ftf INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email);

CREATE TABLE IF NOT EXISTS funnel_clicks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_key TEXT NOT NULL,
  source_path TEXT,
  species_slug TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_funnel_target_date ON funnel_clicks(target_key, created_at);

-- SQLite FTS5 Full-Text Search Index + Auto-Sync Triggers
CREATE VIRTUAL TABLE IF NOT EXISTS species_fts USING fts5(
  common_name,
  scientific_name,
  alternate_names_json,
  family,
  summary,
  ecology_notes,
  content='species',
  content_rowid='id'
);

CREATE TRIGGER IF NOT EXISTS species_ai AFTER INSERT ON species BEGIN
  INSERT INTO species_fts(rowid, common_name, scientific_name, alternate_names_json, family, summary, ecology_notes)
  VALUES (new.id, new.common_name, new.scientific_name, new.alternate_names_json, new.family, new.summary, new.ecology_notes);
END;

CREATE TRIGGER IF NOT EXISTS species_ad AFTER DELETE ON species BEGIN
  INSERT INTO species_fts(species_fts, rowid, common_name, scientific_name, alternate_names_json, family, summary, ecology_notes)
  VALUES('delete', old.id, old.common_name, old.scientific_name, old.alternate_names_json, old.family, old.summary, old.ecology_notes);
END;

CREATE TRIGGER IF NOT EXISTS species_au AFTER UPDATE ON species BEGIN
  INSERT INTO species_fts(species_fts, rowid, common_name, scientific_name, alternate_names_json, family, summary, ecology_notes)
  VALUES('delete', old.id, old.common_name, old.scientific_name, old.alternate_names_json, old.family, old.summary, old.ecology_notes);
  INSERT INTO species_fts(rowid, common_name, scientific_name, alternate_names_json, family, summary, ecology_notes)
  VALUES (new.id, new.common_name, new.scientific_name, new.alternate_names_json, new.family, new.summary, new.ecology_notes);
END;
