import React, { useEffect, useMemo, useState } from 'react';
import { TAXON_GROUP_LABELS, type TaxonGroup } from '../data/types';

export interface CompactSpeciesCard {
  slug: string;
  scientific_name: string;
  common_name: string;
  kingdom: string;
  taxon_group: TaxonGroup;
  family: string;
  nsw_status: string;
  is_big_scrub_endemic: boolean;
  is_keystone: boolean;
  summary: string;
  stratum?: string;
  is_koala_food_tree?: boolean;
  is_bush_food?: boolean;
  myrtle_rust_risk?: string;
  remnant_slugs?: string[];
  thumb_url?: string | null;
  photographer_name?: string | null;
  license_code?: string | null;
}

export interface RemnantOption {
  slug: string;
  name: string;
  suburb: string;
  species_count: number;
}

interface Props {
  initialItems: CompactSpeciesCard[];
  initialMatchedCount?: number;
  remnants: RemnantOption[];
  initialKingdom?: string;
  initialGroup?: string;
  initialFamily?: string;
  initialRemnant?: string;
  initialStratum?: string;
  initialLetter?: string;
  initialThreatenedOnly?: boolean;
  initialBushFoodOnly?: boolean;
  initialKoalaOnly?: boolean;
}

let cachedFullIndex: CompactSpeciesCard[] | null = null;
let fullIndexPromise: Promise<CompactSpeciesCard[] | null> | null = null;

async function loadFullSpeciesIndex(): Promise<CompactSpeciesCard[] | null> {
  if (cachedFullIndex) return cachedFullIndex;
  if (!fullIndexPromise) {
    fullIndexPromise = fetch('/data/species-index.json')
      .then((r) => (r.ok ? (r.json() as Promise<CompactSpeciesCard[]>) : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) cachedFullIndex = data;
        return cachedFullIndex;
      })
      .catch(() => null);
  }
  return fullIndexPromise;
}

const KINGDOM_TO_PATH: Record<string, string> = {
  plantae: '/species/plants',
  animalia: '/species/animals',
  fungi: '/species/fungi',
};

const GROUP_TO_PATH: Record<string, string> = {
  tree: '/species/trees',
  shrub: '/species/shrubs',
  vine: '/species/vines',
  fern: '/species/ferns',
  epiphyte_orchid: '/species/orchids',
  palm: '/species/palms',
  herb_groundcover: '/species/groundcovers',
  bird: '/species/birds',
  mammal: '/species/mammals',
  reptile: '/species/reptiles',
  frog: '/species/frogs',
  invertebrate: '/species/invertebrates',
  fungus: '/species/fungi',
};

function slugifyFamilyName(fam: string): string {
  return fam
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildCanonicalFilterUrl(state: {
  query: string;
  kingdom: string;
  group: string;
  family: string;
  remnant: string;
  stratum: string;
  letter: string;
  sortBy: string;
  threatenedOnly: boolean;
  bushFoodOnly: boolean;
  koalaOnly: boolean;
  page: number;
}): string {
  let basePath = '/species';
  const params = new URLSearchParams();

  // Promote the strongest active facet into a clean canonical SEO path!
  let usedGroup = false;
  let usedKingdom = false;
  let usedRemnant = false;
  let usedFamily = false;
  let usedStratum = false;
  let usedLetter = false;
  let usedThreatened = false;
  let usedBushFood = false;
  let usedKoala = false;

  if (state.group && GROUP_TO_PATH[state.group]) {
    basePath = GROUP_TO_PATH[state.group];
    usedGroup = true;
    usedKingdom = true;
  } else if (state.kingdom && KINGDOM_TO_PATH[state.kingdom]) {
    basePath = KINGDOM_TO_PATH[state.kingdom];
    usedKingdom = true;
  } else if (state.remnant) {
    basePath = `/species/reserve/${encodeURIComponent(state.remnant)}`;
    usedRemnant = true;
  } else if (state.family) {
    basePath = `/species/family/${slugifyFamilyName(state.family)}`;
    usedFamily = true;
  } else if (state.stratum) {
    basePath = `/species/stratum/${encodeURIComponent(state.stratum)}`;
    usedStratum = true;
  } else if (state.threatenedOnly && !state.bushFoodOnly && !state.koalaOnly && !state.letter && !state.query) {
    basePath = '/species/threatened';
    usedThreatened = true;
  } else if (state.bushFoodOnly) {
    basePath = '/species/bush-food';
    usedBushFood = true;
  } else if (state.koalaOnly) {
    basePath = '/species/koala-trees';
    usedKoala = true;
  } else if (state.letter) {
    basePath = `/species/a-z/${state.letter.toLowerCase()}`;
    usedLetter = true;
  }

  // Append remaining combined filters in deterministic alphabetical order
  if (state.bushFoodOnly && !usedBushFood) params.set('bushfood', '1');
  if (state.family && !usedFamily) params.set('family', state.family);
  if (state.group && !usedGroup) params.set('group', state.group);
  if (state.kingdom && !usedKingdom) params.set('kingdom', state.kingdom);
  if (state.koalaOnly && !usedKoala) params.set('koala', '1');
  if (state.letter && !usedLetter) params.set('letter', state.letter);
  if (state.page > 1) params.set('page', String(state.page));
  if (state.query.trim()) params.set('q', state.query.trim());
  if (state.remnant && !usedRemnant) params.set('remnant', state.remnant);
  if (state.sortBy && state.sortBy !== 'featured') params.set('sort', state.sortBy);
  if (state.stratum && !usedStratum) params.set('stratum', state.stratum);
  if (state.threatenedOnly && !usedThreatened) params.set('threatened', '1');

  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

const PAGE_SIZE = 36;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const STATUS_RANK: Record<string, number> = {
  'Critically Endangered': 0,
  Endangered: 1,
  Vulnerable: 2,
  'Near Threatened': 3,
  'Least Concern': 4,
};

const STATUS_STYLES: Record<string, string> = {
  'Critically Endangered': 'bg-red-100 text-red-900 border-red-300',
  Endangered: 'bg-rose-100 text-rose-900 border-rose-300',
  Vulnerable: 'bg-amber-100 text-amber-900 border-amber-300',
  'Least Concern': 'bg-emerald-50 text-canopy-800 border-emerald-200',
};

export default function SpeciesDirectory({
  initialItems,
  initialMatchedCount,
  remnants,
  initialKingdom = '',
  initialGroup = '',
  initialFamily = '',
  initialRemnant = '',
  initialStratum = '',
  initialLetter = '',
  initialThreatenedOnly = false,
  initialBushFoodOnly = false,
  initialKoalaOnly = false,
}: Props) {
  const [allItems, setAllItems] = useState<CompactSpeciesCard[]>(cachedFullIndex || initialItems);
  const [indexLoaded, setIndexLoaded] = useState<boolean>(Boolean(cachedFullIndex));
  const [query, setQuery] = useState('');
  const [kingdom, setKingdom] = useState(initialKingdom);
  const [group, setGroup] = useState(initialGroup);
  const [family, setFamily] = useState(initialFamily);
  const [remnant, setRemnant] = useState(initialRemnant);
  const [stratum, setStratum] = useState(initialStratum);
  const [letter, setLetter] = useState(initialLetter);
  const [sortBy, setSortBy] = useState<'featured' | 'az' | 'za' | 'scientific' | 'status'>('featured');
  const [threatenedOnly, setThreatenedOnly] = useState(initialThreatenedOnly);
  const [bushFoodOnly, setBushFoodOnly] = useState(initialBushFoodOnly);
  const [koalaOnly, setKoalaOnly] = useState(initialKoalaOnly);
  const [page, setPage] = useState(1);
  const [hydrated, setHydrated] = useState(false);
  const [liveItems, setLiveItems] = useState<CompactSpeciesCard[] | null>(null);
  const [liveTotal, setLiveTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  // Hydrate full 954-species index once from edge-cached JSON so HTML stays tiny (~20KB/page)
  useEffect(() => {
    let active = true;
    loadFullSpeciesIndex().then((full) => {
      if (active && full) {
        setAllItems(full);
        setIndexLoaded(true);
        if (typeof window !== 'undefined' && !initialFamily && window.location.pathname.startsWith('/species/family/')) {
          const famSlug = window.location.pathname.slice('/species/family/'.length).replace(/\/+$/, '').toLowerCase();
          const matchItem = full.find((it) => slugifyFamilyName(it.family) === famSlug);
          if (matchItem) setFamily(matchItem.family);
        }
      }
    });
    return () => {
      active = false;
    };
  }, [initialFamily]);

  // Sync URL query params on mount (supports combined URLs like /species/fungi?family=Polyporaceae&remnant=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('q')) setQuery(sp.get('q') || '');
    if (sp.get('kingdom')) setKingdom(sp.get('kingdom') || '');
    if (sp.get('group')) setGroup(sp.get('group') || '');
    if (sp.get('family')) setFamily(sp.get('family') || '');
    else if (!initialFamily && window.location.pathname.startsWith('/species/family/')) {
      const famSlug = window.location.pathname.slice('/species/family/'.length).replace(/\/+$/, '').toLowerCase();
      if (famSlug) {
        const matchItem = (cachedFullIndex || initialItems).find((it) => slugifyFamilyName(it.family) === famSlug);
        if (matchItem) setFamily(matchItem.family);
      }
    }
    if (sp.get('remnant') || sp.get('reserve')) setRemnant(sp.get('remnant') || sp.get('reserve') || '');
    if (sp.get('stratum')) setStratum(sp.get('stratum') || '');
    if (sp.get('letter')) setLetter((sp.get('letter') || '').toUpperCase().slice(0, 1));
    if (sp.get('sort') && ['featured', 'az', 'za', 'scientific', 'status'].includes(sp.get('sort') || '')) {
      setSortBy(sp.get('sort') as any);
    }
    if (sp.get('threatened') === '1') setThreatenedOnly(true);
    if (sp.get('bushfood') === '1') setBushFoodOnly(true);
    if (sp.get('koala') === '1') setKoalaOnly(true);
    const p = parseInt(sp.get('page') || '1', 10);
    if (p > 1) setPage(p);
    setHydrated(true);
  }, []);

  // Keep browser URL & document <link rel="canonical"> cleanly synced to every filter configuration!
  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    const nextUrl = buildCanonicalFilterUrl({
      query,
      kingdom,
      group,
      family,
      remnant,
      stratum,
      letter,
      sortBy,
      threatenedOnly,
      bushFoodOnly,
      koalaOnly,
      page,
    });
    const current = window.location.pathname + window.location.search;
    if (nextUrl !== current) {
      window.history.replaceState(null, '', nextUrl);
    }
    const canonEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (canonEl) {
      // Strip free-text ?q= and non-default ?sort= from canonical URL per Google SEO best practice
      const canonUrl = buildCanonicalFilterUrl({
        query: '',
        kingdom,
        group,
        family,
        remnant,
        stratum,
        letter,
        sortBy: 'featured',
        threatenedOnly,
        bushFoodOnly,
        koalaOnly,
        page,
      });
      canonEl.href = `https://bigscrub.com.au${canonUrl}`;
    }
  }, [hydrated, query, kingdom, group, family, remnant, stratum, letter, sortBy, threatenedOnly, bushFoodOnly, koalaOnly, page]);

  // Dynamically compute taxonomic Family options with counts (scoped to active kingdom/group/remnant)
  const familyOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of allItems) {
      if (kingdom && item.kingdom !== kingdom) continue;
      if (group && item.taxon_group !== group) continue;
      if (remnant && !(item.remnant_slugs || []).includes(remnant)) continue;
      if (!item.family || item.family === 'Unknown') continue;
      counts.set(item.family, (counts.get(item.family) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [allItems, kingdom, group, remnant]);

  // Base filtered list (before A-Z letter filter, so we can highlight available letters)
  const filteredBeforeLetter = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItems.filter((item) => {
      if (kingdom && item.kingdom !== kingdom) return false;
      if (group && item.taxon_group !== group) return false;
      if (family && item.family !== family) return false;
      if (remnant && !(item.remnant_slugs || []).includes(remnant)) return false;
      if (stratum && item.stratum !== stratum) return false;
      if (threatenedOnly && !['Vulnerable', 'Endangered', 'Critically Endangered'].includes(item.nsw_status)) return false;
      if (bushFoodOnly && !item.is_bush_food) return false;
      if (koalaOnly && !item.is_koala_food_tree) return false;
      if (q) {
        const hay = `${item.common_name} ${item.scientific_name} ${item.family} ${item.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allItems, query, kingdom, group, family, remnant, stratum, threatenedOnly, bushFoodOnly, koalaOnly]);

  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    for (const item of filteredBeforeLetter) {
      const ch = (item.common_name || '').trim().charAt(0).toUpperCase();
      if (/^[A-Z]$/.test(ch)) set.add(ch);
    }
    return set;
  }, [filteredBeforeLetter]);

  const filteredLocal = useMemo(() => {
    const list = letter
      ? filteredBeforeLetter.filter((item) => (item.common_name || '').trim().toUpperCase().startsWith(letter))
      : [...filteredBeforeLetter];

    list.sort((a, b) => {
      if (sortBy === 'az') return a.common_name.localeCompare(b.common_name);
      if (sortBy === 'za') return b.common_name.localeCompare(a.common_name);
      if (sortBy === 'scientific') return a.scientific_name.localeCompare(b.scientific_name);
      if (sortBy === 'status') {
        const diff = (STATUS_RANK[a.nsw_status] ?? 4) - (STATUS_RANK[b.nsw_status] ?? 4);
        return diff !== 0 ? diff : a.common_name.localeCompare(b.common_name);
      }
      if (a.is_keystone !== b.is_keystone) return a.is_keystone ? -1 : 1;
      return a.common_name.localeCompare(b.common_name);
    });
    return list;
  }, [filteredBeforeLetter, letter, sortBy]);

  // Query live Cloudflare Worker D1 FTS5 API when user enters a multi-word search
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setLiveItems(null);
      setLiveTotal(null);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ q, limit: '100', sort: sortBy });
        if (kingdom) params.set('kingdom', kingdom);
        if (group) params.set('group', group);
        if (family) params.set('family', family);
        if (remnant) params.set('remnant', remnant);
        if (stratum) params.set('stratum', stratum);
        if (letter) params.set('letter', letter);
        if (threatenedOnly) params.set('threatened', '1');
        if (bushFoodOnly) params.set('bushfood', '1');
        if (koalaOnly) params.set('koala', '1');

        const res = await fetch(`/api/species?${params.toString()}`, { signal: ctrl.signal });
        if (res.ok) {
          const data = (await res.json()) as { items?: any[]; total: number; media_base: string };
          const mapped: CompactSpeciesCard[] = (data.items || []).map((row) => ({
            slug: row.slug,
            scientific_name: row.scientific_name,
            common_name: row.common_name,
            kingdom: row.kingdom,
            taxon_group: row.taxon_group,
            family: row.family,
            nsw_status: row.nsw_status,
            is_big_scrub_endemic: Boolean(row.is_big_scrub_endemic),
            is_keystone: Boolean(row.is_keystone),
            summary: row.summary,
            stratum: row.stratum,
            is_koala_food_tree: Boolean(row.is_koala_food_tree),
            is_bush_food: Boolean(row.is_bush_food),
            myrtle_rust_risk: row.myrtle_rust_risk,
            thumb_url: row.thumb_key ? `${data.media_base}/${row.thumb_key}` : null,
            photographer_name: row.photographer_name,
            license_code: row.license_code,
          }));
          setLiveItems(mapped);
          setLiveTotal(data.total);
        }
      } catch {
        // Fallback smoothly to local filtered snapshot
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, kingdom, group, family, remnant, stratum, letter, sortBy, threatenedOnly, bushFoodOnly, koalaOnly]);

  const activeList = liveItems !== null ? liveItems : filteredLocal;
  const totalCount =
    liveTotal !== null
      ? liveTotal
      : !indexLoaded && initialMatchedCount !== undefined
        ? initialMatchedCount
        : filteredLocal.length;
  const totalPages = Math.max(1, Math.ceil(activeList.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const shown = activeList.slice(startIdx, startIdx + PAGE_SIZE);

  const selectedRemnantObj = remnants.find((r) => r.slug === remnant);
  const hasFilters = Boolean(query || kingdom || group || family || remnant || stratum || letter || threatenedOnly || bushFoodOnly || koalaOnly);

  const resetAll = () => {
    setQuery('');
    setKingdom('');
    setGroup('');
    setFamily('');
    setRemnant('');
    setStratum('');
    setLetter('');
    setSortBy('featured');
    setThreatenedOnly(false);
    setBushFoodOnly(false);
    setKoalaOnly(false);
    setPage(1);
  };

  const goToPage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(nextPage, totalPages));
    setPage(clamped);
    if (typeof window !== 'undefined') {
      document.getElementById('species-results-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div id="species-results-top">
      {/* Search & Multi-Facet Filter Control Panel */}
      <div className="rounded-2xl bg-white border border-mist-200 p-4 sm:p-6 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label htmlFor="species-search" className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">
              Search Common, Scientific or Family Name
            </label>
            <input
              id="species-search"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="e.g. Strangler Fig, Wompoo, Birdwing, Macadamia, Ficus..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-mist-200 bg-mist-50/70 text-sm focus:outline-none focus:ring-2 focus:ring-canopy-600"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="kingdom-filter" className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">
              Kingdom
            </label>
            <select
              id="kingdom-filter"
              value={kingdom}
              onChange={(e) => {
                setKingdom(e.target.value);
                setGroup('');
                setFamily('');
                setPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-mist-200 bg-mist-50/70 text-sm"
            >
              <option value="">All Life</option>
              <option value="plantae">Native Plants</option>
              <option value="animalia">Native Animals</option>
              <option value="fungi">Rainforest Fungi</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="group-filter" className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">
              Taxon Group
            </label>
            <select
              id="group-filter"
              value={group}
              onChange={(e) => {
                setGroup(e.target.value);
                setFamily('');
                setPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-mist-200 bg-mist-50/70 text-sm"
            >
              <option value="">All Groups</option>
              {(Object.entries(TAXON_GROUP_LABELS) as Array<[TaxonGroup, string]>).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="stratum-filter" className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">
              Flora Stratum
            </label>
            <select
              id="stratum-filter"
              value={stratum}
              onChange={(e) => {
                setStratum(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-mist-200 bg-mist-50/70 text-sm"
            >
              <option value="">Any Stratum</option>
              <option value="emergent">Emergent</option>
              <option value="canopy">Canopy</option>
              <option value="midstorey">Midstorey</option>
              <option value="understorey">Understorey</option>
              <option value="groundcover">Groundcover</option>
              <option value="vine">Vine / Climber</option>
              <option value="epiphyte">Epiphyte / Orchid</option>
            </select>
          </div>
        </div>

        {/* Row 2: Reserve/Remnant, Taxonomic Family & Sort */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label htmlFor="remnant-filter" className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">
              Filter by Reserve / Big Scrub Remnant
            </label>
            <select
              id="remnant-filter"
              value={remnant}
              onChange={(e) => {
                setRemnant(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-mist-200 bg-mist-50/70 text-sm"
            >
              <option value="">All 13 Big Scrub Reserves</option>
              {remnants.map((r) => (
                <option key={r.slug} value={r.slug}>
                  {r.name} — {r.suburb} ({r.species_count} species)
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label htmlFor="family-filter" className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">
              Taxonomic Family ({familyOptions.length})
            </label>
            <select
              id="family-filter"
              value={family}
              onChange={(e) => {
                setFamily(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-mist-200 bg-mist-50/70 text-sm"
            >
              <option value="">All Families</option>
              {familyOptions.map((f) => (
                <option key={f.name} value={f.name}>
                  {f.name} ({f.count})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="sort-filter" className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">
              Sort Order
            </label>
            <select
              id="sort-filter"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as any);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-mist-200 bg-mist-50/70 text-sm"
            >
              <option value="featured">Keystone &amp; Featured First</option>
              <option value="az">Common Name (A–Z)</option>
              <option value="za">Common Name (Z–A)</option>
              <option value="scientific">Scientific Name (A–Z)</option>
              <option value="status">Conservation Status (Most Threatened)</option>
            </select>
          </div>
        </div>

        {/* A–Z Quick-Jump Bar (crawlable <a> links for Googlebot + instant client filtering) */}
        <div className="pt-3 border-t border-mist-100">
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-500 mr-1.5">A–Z:</span>
            <a
              href="/species"
              onClick={(e) => {
                e.preventDefault();
                setLetter('');
                setPage(1);
              }}
              className={`px-2 py-1 rounded-md text-xs font-semibold transition-colors ${
                letter === ''
                  ? 'bg-canopy-800 text-white'
                  : 'text-ink-700 hover:bg-mist-100'
              }`}
            >
              All
            </a>
            {ALPHABET.map((ch) => {
              const hasAny = availableLetters.has(ch);
              const active = letter === ch;
              if (!hasAny) {
                return (
                  <span
                    key={ch}
                    className="w-7 h-7 inline-flex items-center justify-center rounded-md text-xs font-semibold text-ink-300 opacity-35"
                  >
                    {ch}
                  </span>
                );
              }
              return (
                <a
                  key={ch}
                  href={`/species/a-z/${ch.toLowerCase()}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setLetter(active ? '' : ch);
                    setPage(1);
                  }}
                  className={`w-7 h-7 inline-flex items-center justify-center rounded-md text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-canopy-800 text-white'
                      : 'text-ink-700 hover:bg-mist-100'
                  }`}
                >
                  {ch}
                </a>
              );
            })}
          </div>
        </div>

        {/* Trait Toggle Chips + Result Counter */}
        <div className="pt-3 border-t border-mist-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setThreatenedOnly((v) => !v);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                threatenedOnly
                  ? 'bg-rose-700 text-white border-rose-700'
                  : 'bg-mist-50 text-ink-700 border-mist-200 hover:bg-mist-100'
              }`}
            >
              Threatened Species Only
            </button>
            <button
              type="button"
              onClick={() => {
                setBushFoodOnly((v) => !v);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                bushFoodOnly
                  ? 'bg-basalt-700 text-white border-basalt-700'
                  : 'bg-mist-50 text-ink-700 border-mist-200 hover:bg-mist-100'
              }`}
            >
              Bush Food Flora
            </button>
            <button
              type="button"
              onClick={() => {
                setKoalaOnly((v) => !v);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                koalaOnly
                  ? 'bg-canopy-800 text-white border-canopy-800'
                  : 'bg-mist-50 text-ink-700 border-mist-200 hover:bg-mist-100'
              }`}
            >
              Primary Koala Food Trees
            </button>
            {hasFilters && (
              <button
                type="button"
                onClick={resetAll}
                className="px-3 py-1.5 rounded-full text-xs font-semibold text-basalt-700 hover:underline"
              >
                Reset All Filters
              </button>
            )}
          </div>

          <p className="text-xs font-medium text-ink-500">
            {loading
              ? 'Searching D1 database...'
              : `Showing ${activeList.length === 0 ? 0 : startIdx + 1}–${Math.min(startIdx + PAGE_SIZE, activeList.length)} of ${totalCount} verified Big Scrub species`}
          </p>
        </div>

        {/* Active Remnant Info Pill */}
        {selectedRemnantObj && (
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-canopy-900">
              Showing verified species recorded at <strong>{selectedRemnantObj.name}</strong> ({selectedRemnantObj.suburb}).
              <span className="text-ink-500 ml-1">Sensitive Endangered locations are hidden per NSW BioNet guidelines.</span>
            </span>
            <a href={`/visit/${selectedRemnantObj.slug}`} className="font-semibold text-canopy-800 hover:underline">
              Open {selectedRemnantObj.name} Visitor Guide &rarr;
            </a>
          </div>
        )}
      </div>

      {/* Species Grid */}
      {shown.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-mist-200 bg-white p-10 text-center">
          <p className="font-serif text-xl font-bold text-canopy-900">No matching Big Scrub species found</p>
          <p className="mt-2 text-sm text-ink-500">
            Try clearing a filter or searching by family name (e.g. Myrtaceae, Lauraceae, Orchidaceae, Columbidae).
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="mt-4 px-4 py-2 rounded-xl bg-canopy-800 text-white text-sm font-semibold"
          >
            Show All Species
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {shown.map((sp) => (
            <a
              key={sp.slug}
              href={`/species/${sp.slug}`}
              className="group rounded-2xl overflow-hidden bg-white border border-mist-200 hover:border-canopy-600/50 hover:shadow-md transition-all flex flex-col"
            >
              <div className="relative aspect-[4/3] bg-canopy-950 overflow-hidden">
                {sp.thumb_url ? (
                  <img
                    src={sp.thumb_url}
                    alt={`${sp.common_name} (${sp.scientific_name})`}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-canopy-900 to-canopy-950 text-mist-100/75">
                    <span className="text-xs uppercase tracking-widest text-fern-400 font-semibold">
                      {TAXON_GROUP_LABELS[sp.taxon_group] || sp.taxon_group}
                    </span>
                    <span className="mt-2 font-serif italic text-lg text-white">{sp.scientific_name}</span>
                  </div>
                )}

                <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-canopy-950/80 text-mist-50 backdrop-blur-sm">
                    {TAXON_GROUP_LABELS[sp.taxon_group] || sp.taxon_group}
                  </span>
                  {sp.nsw_status !== 'Least Concern' && (
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        STATUS_STYLES[sp.nsw_status] || 'bg-amber-100 text-amber-900 border-amber-300'
                      }`}
                    >
                      {sp.nsw_status}
                    </span>
                  )}
                </div>

                {sp.photographer_name && (
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/60 text-[10px] text-white/85 backdrop-blur-sm">
                    Photo: {sp.photographer_name} ({sp.license_code})
                  </span>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-lg font-bold text-canopy-900 group-hover:text-canopy-700 transition-colors">
                      {sp.common_name}
                    </h3>
                    <p className="text-xs italic text-ink-500 mt-0.5">
                      {sp.scientific_name} · <span className="not-italic font-mono">{sp.family}</span>
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-sm text-ink-700 line-clamp-2 leading-relaxed flex-1">{sp.summary}</p>

                <div className="mt-4 pt-3 border-t border-mist-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap gap-1.5">
                    {sp.stratum && (
                      <span className="px-2 py-0.5 rounded bg-mist-100 text-canopy-900 font-medium capitalize">
                        {sp.stratum}
                      </span>
                    )}
                    {sp.is_bush_food && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-basalt-700 font-medium">Bush Food</span>
                    )}
                    {sp.is_koala_food_tree && (
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-canopy-900 font-medium">Koala Tree</span>
                    )}
                    {(sp.remnant_slugs?.length ?? 0) > 0 && (
                      <span className="px-2 py-0.5 rounded bg-mist-100 text-ink-700 font-medium">
                        {sp.remnant_slugs!.length} {sp.remnant_slugs!.length === 1 ? 'reserve' : 'reserves'}
                      </span>
                    )}
                  </div>
                  <span className="font-semibold text-canopy-700 group-hover:translate-x-0.5 transition-transform">
                    Profile &rarr;
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}

      {/* Numbered Pagination Controls */}
      {totalPages > 1 && (
        <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => goToPage(safePage - 1)}
            className="px-4 py-2 rounded-xl border border-mist-200 bg-white text-sm font-semibold text-canopy-900 hover:bg-mist-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            &larr; Previous
          </button>

          {Array.from({ length: totalPages }, (_, idx) => idx + 1)
            .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 2)
            .reduce<Array<number | 'gap'>>((acc, p, idx, arr) => {
              if (idx > 0 && p - arr[idx - 1] > 1) acc.push('gap');
              acc.push(p);
              return acc;
            }, [])
            .map((entry, idx) =>
              entry === 'gap' ? (
                <span key={`gap-${idx}`} className="px-2 text-ink-500 text-sm">
                  &hellip;
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  onClick={() => goToPage(entry)}
                  className={`w-10 h-10 rounded-xl text-sm font-bold transition-colors ${
                    entry === safePage
                      ? 'bg-canopy-900 text-white shadow-sm'
                      : 'border border-mist-200 bg-white text-canopy-900 hover:bg-mist-50'
                  }`}
                >
                  {entry}
                </button>
              )
            )}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => goToPage(safePage + 1)}
            className="px-4 py-2 rounded-xl border border-mist-200 bg-white text-sm font-semibold text-canopy-900 hover:bg-mist-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Next &rarr;
          </button>
        </div>
      )}
    </div>
  );
}
