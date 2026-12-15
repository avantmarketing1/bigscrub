import React, { useEffect, useState } from 'react';
import TurnstileWidget from './TurnstileWidget';

interface SightingRow {
  id: number;
  observed_on: string;
  observer_name: string;
  notes: string | null;
  suburb_or_area: string | null;
  species_slug: string | null;
  common_name: string | null;
  species_name_free: string | null;
  scientific_name: string | null;
  nsw_status: string | null;
  is_sensitive_location: number;
  remnant_slug: string | null;
  remnant_name: string | null;
}

interface Props {
  speciesOptions: Array<{ slug: string; common_name: string; scientific_name: string }>;
  remnantOptions: Array<{ slug: string; name: string }>;
}

export default function SightingsBoard({ speciesOptions, remnantOptions }: Props) {
  const [items, setItems] = useState<SightingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [observerName, setObserverName] = useState('');
  const [speciesSlug, setSpeciesSlug] = useState('');
  const [speciesFree, setSpeciesFree] = useState('');
  const [remnantSlug, setRemnantSlug] = useState('');
  const [suburb, setSuburb] = useState('');
  const [observedOn, setObservedOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/sightings')
      .then((r) => (r.ok ? (r.json() as Promise<{ sightings?: SightingRow[] }>) : Promise.resolve({ sightings: [] })))
      .then((d) => setItems(d.sightings || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg('');
    setErrMsg('');
    try {
      const res = await fetch('/api/sightings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          observer_name: observerName,
          species_slug: speciesSlug,
          species_name: speciesFree,
          remnant_slug: remnantSlug,
          suburb,
          observed_on: observedOn,
          notes,
          website,
          'cf-turnstile-response': turnstileToken,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setErrMsg(data.error || 'Could not submit sighting.');
      } else {
        setStatusMsg(data.message || 'Sighting submitted!');
        setSpeciesSlug('');
        setSpeciesFree('');
        setNotes('');
      }
    } catch {
      setErrMsg('Network error submitting sighting.');
    } finally {
      setSubmitting(false);
      setTurnstileReset((n) => n + 1);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-7 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-bold text-canopy-900">Recent Verified Field Sightings</h2>
          <span className="text-xs font-medium text-ink-500">Sensitive locations auto-protected</span>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-mist-200 bg-white p-8 text-sm text-ink-500">Loading field sightings from D1...</div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-mist-200 bg-white p-8 text-sm text-ink-500">
            No sightings yet—be the first to log a Big Scrub wildlife or flora sighting!
          </div>
        ) : (
          items.map((item) => (
            <article key={item.id} className="rounded-2xl border border-mist-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  {item.species_slug ? (
                    <a href={`/species/${item.species_slug}`} className="font-serif text-lg font-bold text-canopy-900 hover:underline">
                      {item.common_name}
                    </a>
                  ) : (
                    <span className="font-serif text-lg font-bold text-canopy-900">{item.species_name_free}</span>
                  )}
                  {item.scientific_name && <span className="ml-2 text-xs italic text-ink-500">{item.scientific_name}</span>}
                </div>
                <span className="text-xs font-mono text-ink-500">{item.observed_on}</span>
              </div>
              {item.notes && <p className="mt-2 text-sm text-ink-700 leading-relaxed">{item.notes}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-500">
                <span className="font-semibold text-canopy-800">{item.remnant_name || item.suburb_or_area || 'Northern Rivers NSW'}</span>
                <span>· Reported by {item.observer_name}</span>
                {Boolean(item.is_sensitive_location) && (
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">Geoprivacy Protected</span>
                )}
              </div>
            </article>
          ))
        )}
      </div>

      <div className="lg:col-span-5">
        <div className="rounded-2xl border border-mist-200 bg-white p-6 shadow-sm sticky top-24">
          <h3 className="font-serif text-xl font-bold text-canopy-900">Log a Big Scrub Sighting</h3>
          <p className="mt-1 text-xs text-ink-500 leading-relaxed">
            Spotted a Wompoo Fruit-Dove, Land Mullet, Platypus, or rare rainforest blossom? Share it with the community. Exact
            locations of Endangered &amp; sensitive species are automatically hidden per NSW BioNet guidelines.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <input type="text" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" tabIndex={-1} autoComplete="off" />

            <div>
              <label className="block text-xs font-semibold text-ink-700 mb-1">Your Name / Handle *</label>
              <input
                type="text"
                required
                value={observerName}
                onChange={(e) => setObserverName(e.target.value)}
                placeholder="e.g. Sarah · Alstonville"
                className="w-full px-3 py-2 rounded-xl border border-mist-200 bg-mist-50/70 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-700 mb-1">Select Species from Database</label>
              <select
                value={speciesSlug}
                onChange={(e) => setSpeciesSlug(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-mist-200 bg-mist-50/70 text-sm"
              >
                <option value="">-- Choose a documented species --</option>
                {speciesOptions.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.common_name} ({s.scientific_name})
                  </option>
                ))}
              </select>
            </div>

            {!speciesSlug && (
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Or Enter Species Name *</label>
                <input
                  type="text"
                  required={!speciesSlug}
                  value={speciesFree}
                  onChange={(e) => setSpeciesFree(e.target.value)}
                  placeholder="Common or scientific name"
                  className="w-full px-3 py-2 rounded-xl border border-mist-200 bg-mist-50/70 text-sm"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Remnant / Reserve</label>
                <select
                  value={remnantSlug}
                  onChange={(e) => setRemnantSlug(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-mist-200 bg-mist-50/70 text-sm"
                >
                  <option value="">Other / Private Land</option>
                  {remnantOptions.map((r) => (
                    <option key={r.slug} value={r.slug}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Date Spotted *</label>
                <input
                  type="date"
                  required
                  value={observedOn}
                  onChange={(e) => setObservedOn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-mist-200 bg-mist-50/70 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-700 mb-1">Suburb / Locality</label>
              <input
                type="text"
                value={suburb}
                onChange={(e) => setSuburb(e.target.value)}
                placeholder="e.g. Clunes, Dunoon, Alstonville, Koonorigan"
                className="w-full px-3 py-2 rounded-xl border border-mist-200 bg-mist-50/70 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-700 mb-1">Field Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Behaviour, fruiting tree, call heard, weather..."
                className="w-full px-3 py-2 rounded-xl border border-mist-200 bg-mist-50/70 text-sm"
              />
            </div>

            <TurnstileWidget
              action="sighting"
              onToken={setTurnstileToken}
              resetCounter={turnstileReset}
            />

            {statusMsg && <p className="text-xs font-semibold text-canopy-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">{statusMsg}</p>}
            {errMsg && <p className="text-xs font-semibold text-rose-800 bg-rose-50 border border-rose-200 rounded-xl p-3">{errMsg}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-canopy-800 hover:bg-canopy-900 text-white text-sm font-bold transition-colors disabled:opacity-60"
            >
              {submitting ? 'Submitting Sighting...' : 'Submit Sighting for Verification'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
