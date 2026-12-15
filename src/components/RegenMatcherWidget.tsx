import React, { useState } from 'react';
import TurnstileWidget from './TurnstileWidget';

interface MatchedSpecies {
  slug: string;
  common_name: string;
  scientific_name: string;
  stratum: string;
  succession_stage: string;
  height_m: number;
  spacing_min_m: number;
  spacing_max_m: number;
  myrtle_rust_risk: string;
  is_koala_food_tree: boolean;
  is_bush_food: boolean;
  thumb_url: string | null;
}

interface MatchResponse {
  matched_count: number;
  preview: MatchedSpecies[];
  canopy_cta_url: string;
  consulting_hint: { label: string; href: string };
}

export default function RegenMatcherWidget() {
  const [landform, setLandform] = useState('sheltered_gully');
  const [soil, setSoil] = useState('krasnozem_basalt');
  const [goal, setGoal] = useState('rainforest_core');
  const [frost, setFrost] = useState('light');
  const [myrtleSafe, setMyrtleSafe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MatchResponse | null>(null);
  const [error, setError] = useState('');

  // Lead magnet form
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [postcode, setPostcode] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [leadDone, setLeadDone] = useState<string | null>(null);
  const [leadDownloadUrl, setLeadDownloadUrl] = useState<string | null>(null);
  const [leadBusy, setLeadBusy] = useState(false);

  async function runMatcher(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/regen/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ landform, soil, goal, frost, myrtle_safe: myrtleSafe }),
      });
      if (!res.ok) throw new Error('Could not query species database.');
      const data = (await res.json()) as MatchResponse;
      setResult(data);
    } catch (err: any) {
      setError(err?.message || 'Unable to run species matcher right now.');
    } finally {
      setLoading(false);
    }
  }

  async function submitLead(e: React.FormEvent) {
    e.preventDefault();
    setLeadBusy(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          first_name: firstName,
          postcode,
          landowner_type: 'rural_landowner',
          lead_magnet: 'big-scrub-regen',
          source_path: window.location.pathname,
          'cf-turnstile-response': turnstileToken,
        }),
      });
      const data = (await res.json()) as { message?: string; download_url?: string | null; error?: string };
      if (res.ok) {
        setLeadDone(data.message || 'Sent! Check your inbox for your 5-Year Big Scrub Checklist.');
        setLeadDownloadUrl(data.download_url || null);
      } else {
        setError(data.error || 'Please check your email address.');
      }
    } finally {
      setLeadBusy(false);
      setTurnstileReset((n) => n + 1);
    }
  }

  return (
    <div className="rounded-2xl bg-white border border-mist-200 shadow-sm overflow-hidden">
      <div className="bg-canopy-900 text-mist-50 px-6 py-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-fern-400">
          Live D1 Species Engine · Free Preview
        </p>
        <h3 className="mt-1.5 font-serif text-2xl sm:text-3xl font-bold">
          Big Scrub Property Species Matcher
        </h3>
        <p className="mt-2 text-sm text-mist-100/80 max-w-2xl">
          Match authentic Northern Rivers native trees, shrubs, and vines to your exact landform, soil, and frost risk—then
          open your full 2D/3D property map &amp; nursery order sheet free in Canopy.
        </p>
      </div>

      <form onSubmit={runMatcher} className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-b border-mist-200 bg-mist-50/60">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">Landform</label>
          <select value={landform} onChange={(e) => setLandform(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-mist-200 bg-white text-sm">
            <option value="riparian">Creek Bank / Riparian</option>
            <option value="sheltered_gully">Sheltered Gully</option>
            <option value="mid_slope">Mid Slope</option>
            <option value="exposed_ridge">Exposed Ridge / Windbreak</option>
            <option value="floodplain">Alluvial Floodplain</option>
            <option value="waterlogged">Waterlogged / Soak</option>
            <option value="forest_edge">Rainforest Edge / Buffer</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">Soil Type</label>
          <select value={soil} onChange={(e) => setSoil(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-mist-200 bg-white text-sm">
            <option value="krasnozem_basalt">Red Basalt (Krasnozem)</option>
            <option value="chocolate_basalt">Chocolate Basalt</option>
            <option value="alluvial_loam">Alluvial Creek Loam</option>
            <option value="duplex_clay">Duplex / Clay Loam</option>
            <option value="sandy_coastal">Sandy / Coastal</option>
            <option value="waterlogged_gley">Wet Gley / Heavy Clay</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">Primary Goal</label>
          <select value={goal} onChange={(e) => setGoal(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-mist-200 bg-white text-sm">
            <option value="rainforest_core">Big Scrub Rainforest Core</option>
            <option value="creek_stabilisation">Creek Bank &amp; Erosion Control</option>
            <option value="bird_habitat">Fruit-Dove &amp; Wildlife Corridor</option>
            <option value="koala_corridor">Koala Habitat &amp; Fringe</option>
            <option value="bush_food">Native Bush Food &amp; Macadamias</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">Frost Exposure</label>
          <select value={frost} onChange={(e) => setFrost(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-mist-200 bg-white text-sm">
            <option value="none">Frost-Free Plateau / Ridge</option>
            <option value="light">Occasional Light Frost</option>
            <option value="heavy">Valley Frost Pocket</option>
          </select>
        </div>

        <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-4 pt-1">
          <label className="inline-flex items-center gap-2 text-sm text-ink-700 cursor-pointer">
            <input
              type="checkbox"
              checked={myrtleSafe}
              onChange={(e) => setMyrtleSafe(e.target.checked)}
              className="accent-canopy-700 w-4 h-4"
            />
            Prioritise low / zero <strong>Myrtle Rust</strong> risk species
          </label>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-canopy-800 hover:bg-canopy-900 text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-60"
          >
            {loading ? 'Matching Big Scrub Flora...' : 'Generate Matched Species List'}
          </button>
        </div>
      </form>

      {error && <p className="px-6 py-3 text-sm text-rose-700 bg-rose-50">{error}</p>}

      {result && (
        <div className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-canopy-700">
                {result.matched_count} Compatible Species Found in Database
              </p>
              <h4 className="font-serif text-xl font-bold text-canopy-900">
                Recommended Multi-Strata Starter Mix (Top {result.preview.length})
              </h4>
            </div>
            <a
              href={result.canopy_cta_url}
              rel="noopener"
              className="px-5 py-2.5 rounded-xl bg-fern-500 hover:bg-fern-400 text-canopy-950 text-sm font-bold shadow-sm transition-colors"
            >
              Calculate Exact Stem Counts in Canopy (Free) &rarr;
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {result.preview.map((sp) => (
              <a
                key={sp.slug}
                href={`/species/${sp.slug}`}
                className="flex items-center gap-3.5 p-3 rounded-xl border border-mist-200 hover:border-canopy-600/50 bg-mist-50/40 transition-colors"
              >
                {sp.thumb_url ? (
                  <img
                    src={sp.thumb_url}
                    alt={sp.common_name}
                    className="w-16 h-16 rounded-lg object-cover shrink-0 bg-canopy-950"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-lg bg-canopy-900 text-mist-100 flex items-center justify-center text-xs font-serif italic shrink-0 text-center p-1">
                    {sp.common_name.slice(0, 12)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-serif font-bold text-canopy-900 truncate">{sp.common_name}</p>
                  <p className="text-xs italic text-ink-500 truncate">{sp.scientific_name}</p>
                  <p className="mt-1 text-xs text-ink-700">
                    <span className="capitalize font-semibold text-canopy-800">{sp.stratum}</span> · ~{sp.height_m}m tall · Space {sp.spacing_min_m}–{sp.spacing_max_m}m
                  </p>
                </div>
              </a>
            ))}
          </div>

          {/* Lead Magnet & Consulting Bridge */}
          <div className="mt-6 rounded-xl bg-canopy-950 text-mist-50 p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-fern-400">Free Landowner Download</p>
              <h5 className="mt-1 font-serif text-xl font-bold">
                Get the 5-Year Big Scrub Planting &amp; Weed Control Checklist
              </h5>
              <p className="mt-1.5 text-xs text-mist-100/75 leading-relaxed">
                Includes Northern Rivers seasonal planting windows, staged Camphor &amp; Lantana removal tips, and direct access to Canopy’s free NSW Lot/DP mapping tool.
              </p>
              <a href={result.consulting_hint.href} rel="noopener" className="inline-block mt-3 text-xs font-semibold text-fern-400 hover:underline">
                {result.consulting_hint.label} &rarr;
              </a>
            </div>

            <div className="lg:col-span-6">
              {leadDone ? (
                <div className="rounded-xl bg-canopy-800/80 border border-fern-500/40 p-4 space-y-3">
                  <p className="text-sm font-semibold text-emerald-200">{leadDone}</p>
                  <div className="flex flex-wrap gap-2.5">
                    {leadDownloadUrl && (
                      <a
                        href={leadDownloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block px-4 py-2 rounded-lg bg-fern-500 hover:bg-fern-400 text-canopy-950 text-xs font-bold transition-colors"
                      >
                        Download 5-Year Checklist (PDF) &darr;
                      </a>
                    )}
                    <a
                      href={result.canopy_cta_url}
                      rel="noopener"
                      className="inline-block px-4 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors"
                    >
                      Open Your Free Canopy Property Map &rarr;
                    </a>
                  </div>
                </div>
              ) : (
                <form onSubmit={submitLead} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    placeholder="First name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-sm text-white placeholder:text-mist-100/50"
                  />
                  <input
                    type="text"
                    placeholder="Postcode (e.g. 2480)"
                    value={postcode}
                    onChange={(e) => setPostcode(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-sm text-white placeholder:text-mist-100/50"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-sm text-white placeholder:text-mist-100/50"
                  />
                  <div className="sm:col-span-2">
                    <TurnstileWidget
                      action="lead"
                      theme="dark"
                      onToken={setTurnstileToken}
                      resetCounter={turnstileReset}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={leadBusy}
                    className="sm:col-span-2 px-4 py-2.5 rounded-lg bg-fern-500 hover:bg-fern-400 text-canopy-950 text-sm font-bold transition-colors"
                  >
                    {leadBusy ? 'Unlocking...' : 'Send Me the Big Scrub Regen Checklist'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
