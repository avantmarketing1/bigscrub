import React, { useEffect, useMemo, useState } from 'react';
import { TAXON_GROUP_LABELS, type SpeciesRecord, type TaxonGroup } from '../data/types';

interface CompactSpeciesCard {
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
  thumb_url?: string | null;
  photographer_name?: string | null;
  license_code?: string | null;
}

interface Props {
  initialItems: CompactSpeciesCard[];
  initialKingdom?: string;
  initialGroup?: string;
}

const STATUS_STYLES: Record<string, string> = {
  'Critically Endangered': 'bg-red-100 text-red-900 border-red-300',
  Endangered: 'bg-rose-100 text-rose-900 border-rose-300',
  Vulnerable: 'bg-amber-100 text-amber-900 border-amber-300',
  'Least Concern': 'bg-emerald-50 text-canopy-800 border-emerald-200',
};

export default function SpeciesDirectory({ initialItems, initialKingdom = '', initialGroup = '' }: Props) {
  const [query, setQuery] = useState('');
  const [kingdom, setKingdom] = useState(initialKingdom);
  const [group, setGroup] = useState(initialGroup);
  const [stratum, setStratum] = useState('');
  const [threatenedOnly, setThreatenedOnly] = useState(false);
  const [bushFoodOnly, setBushFoodOnly] = useState(false);
  const [koalaOnly, setKoalaOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(36);
  const [liveItems, setLiveItems] = useState<CompactSpeciesCard[] | null>(null);
  const [liveTotal, setLiveTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  // Instant client-side filter for 0ms responsiveness AND live D1 FTS5 sync when searching
  const filteredLocal = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialItems.filter((item) => {
      if (kingdom && item.kingdom !== kingdom) return false;
      if (group && item.taxon_group !== group) return false;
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
  }, [initialItems, query, kingdom, group, stratum, threatenedOnly, bushFoodOnly, koalaOnly]);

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
        const params = new URLSearchParams({ q, limit: '60' });
        if (kingdom) params.set('kingdom', kingdom);
        if (group) params.set('group', group);
        if (stratum) params.set('stratum', stratum);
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
  }, [query, kingdom, group, stratum, threatenedOnly, bushFoodOnly, koalaOnly]);

  const activeList = liveItems !== null ? liveItems : filteredLocal;
  const totalCount = liveTotal !== null ? liveTotal : filteredLocal.length;
  const shown = activeList.slice(0, visibleCount);

  const resetAll = () => {
    setQuery('');
    setKingdom('');
    setGroup('');
    setStratum('');
    setThreatenedOnly(false);
    setBushFoodOnly(false);
    setKoalaOnly(false);
    setVisibleCount(36);
  };

  return (
    <div>
      {/* Search & Filter Control Panel */}
      <div className="rounded-2xl bg-white border border-mist-200 p-4 sm:p-6 shadow-sm">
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
                setVisibleCount(36);
              }}
              placeholder="e.g. Strangler Fig, Wompoo, Macadamia, Koala, Ficus..."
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
                setVisibleCount(36);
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
                setVisibleCount(36);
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
                setVisibleCount(36);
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

        {/* Trait Toggle Chips */}
        <div className="mt-4 pt-4 border-t border-mist-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setThreatenedOnly((v) => !v)}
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
              onClick={() => setBushFoodOnly((v) => !v)}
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
              onClick={() => setKoalaOnly((v) => !v)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                koalaOnly
                  ? 'bg-canopy-800 text-white border-canopy-800'
                  : 'bg-mist-50 text-ink-700 border-mist-200 hover:bg-mist-100'
              }`}
            >
              Primary Koala Food Trees
            </button>
            {(query || kingdom || group || stratum || threatenedOnly || bushFoodOnly || koalaOnly) && (
              <button
                type="button"
                onClick={resetAll}
                className="px-3 py-1.5 rounded-full text-xs font-semibold text-basalt-700 hover:underline"
              >
                Reset Filters
              </button>
            )}
          </div>

          <p className="text-xs font-medium text-ink-500">
            {loading ? 'Searching D1 database...' : `Showing ${shown.length} of ${totalCount} verified Big Scrub species`}
          </p>
        </div>
      </div>

      {/* Species Grid */}
      {shown.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-mist-200 bg-white p-10 text-center">
          <p className="font-serif text-xl font-bold text-canopy-900">No matching Big Scrub species found</p>
          <p className="mt-2 text-sm text-ink-500">Try clearing a filter or searching by family name (e.g. Moraceae, Myrtaceae, Columbidae).</p>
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

      {visibleCount < activeList.length && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((n) => n + 36)}
            className="px-6 py-3 rounded-xl bg-canopy-900 hover:bg-canopy-800 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            Load More Species ({activeList.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
