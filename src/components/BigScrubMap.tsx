import React, { useEffect, useRef, useState } from 'react';
import type { RemnantRecord, TrailRecord } from '../data/types';

interface Props {
  remnants: RemnantRecord[];
  trails: TrailRecord[];
  focusRemnantSlug?: string;
  focusTrailSlug?: string;
  heightClass?: string;
}

export default function BigScrubMap({
  remnants,
  trails,
  focusRemnantSlug,
  focusTrailSlug,
  heightClass = 'h-[520px]',
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const layersRef = useRef<{ historic?: any; remnants?: any; trails?: any; satellite?: any; osm?: any }>({});
  const [showHistoric, setShowHistoric] = useState(true);
  const [showRemnants, setShowRemnants] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const [basemap, setBasemap] = useState<'satellite' | 'topo'>('satellite');

  useEffect(() => {
    let cancelled = false;
    async function init() {
      if (!containerRef.current || mapRef.current) return;
      const L = await import('leaflet');
      if (cancelled || !containerRef.current) return;

      const focusRem = focusRemnantSlug ? remnants.find((r) => r.slug === focusRemnantSlug) : null;
      const focusTr = focusTrailSlug ? trails.find((t) => t.slug === focusTrailSlug) : null;
      const center: [number, number] = focusTr
        ? [focusTr.trailhead_lat, focusTr.trailhead_lng]
        : focusRem
          ? [focusRem.lat, focusRem.lng]
          : [-28.74, 153.39];
      const zoom = focusTr ? 14 : focusRem ? 13 : 10;

      const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView(center, zoom);
      mapRef.current = map;

      const satellite = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { attribution: 'Imagery &copy; Esri, Maxar · Big Scrub Map' }
      );
      const topo = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      });
      satellite.addTo(map);
      layersRef.current.satellite = satellite;
      layersRef.current.osm = topo;

      // 1. Historic 75,000 ha Big Scrub Polygon
      try {
        const res = await fetch('/data/historic-big-scrub.geojson');
        if (res.ok && !cancelled) {
          const geo = (await res.json()) as Parameters<typeof L.geoJSON>[0];
          const histLayer = L.geoJSON(geo, {
            style: {
              color: '#57a97e',
              weight: 2.5,
              dashArray: '6 5',
              fillColor: '#2f7058',
              fillOpacity: 0.22,
            },
          }).bindPopup(
            '<strong>Historic Big Scrub Rainforest (~75,000 ha)</strong><br/>Pre-1840s continuous lowland subtropical rainforest on Tweed Volcano red basalt soils. Today &lt;1% survives.'
          );
          histLayer.addTo(map);
          layersRef.current.historic = histLayer;
        }
      } catch {}

      // 2. Hiking Trail Polylines
      const trailGroup = L.layerGroup();
      for (const tr of trails) {
        const latlngs = tr.coordinates.map(([lng, lat]) => [lat, lng] as [number, number]);
        const isFocused = tr.slug === focusTrailSlug;
        const poly = L.polyline(latlngs, {
          color: isFocused ? '#f59e0b' : '#fbbf24',
          weight: isFocused ? 5 : 3.5,
          opacity: isFocused ? 1 : 0.85,
        }).bindPopup(
          `<div style="min-width:190px"><strong>${tr.name}</strong><br/><span style="font-size:12px;color:#394842">${tr.distance_km} km · ${tr.grade} · ~${tr.duration_min} min</span><br/><a href="/trails/${tr.slug}" style="color:#1b3f32;font-weight:700;text-decoration:underline;font-size:12px">Open trail guide & GPX &rarr;</a></div>`
        );
        poly.addTo(trailGroup);
        if (isFocused) {
          map.fitBounds(poly.getBounds(), { padding: [45, 45] });
        }
      }
      trailGroup.addTo(map);
      layersRef.current.trails = trailGroup;

      // 3. Surviving Remnant Markers
      const remGroup = L.layerGroup();
      for (const r of remnants) {
        const isOpen = r.public_access === 'open';
        const marker = L.circleMarker([r.lat, r.lng], {
          radius: r.slug === focusRemnantSlug ? 11 : 8,
          fillColor: isOpen ? '#3e8a63' : '#b26142',
          color: '#ffffff',
          weight: 2.5,
          fillOpacity: 0.95,
        }).bindPopup(
          `<div style="min-width:210px">
            <span style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;color:${isOpen ? '#255745' : '#7a3e28'};font-weight:700">${isOpen ? 'Public Access' : 'Conservation Sanctuary'} · ${r.area_ha} ha</span><br/>
            <strong style="font-size:14px">${r.name}</strong><br/>
            <span style="font-size:12px;color:#394842">${r.suburb} (${r.lga})</span><br/>
            <a href="/visit/${r.slug}" style="display:inline-block;margin-top:6px;color:#1b3f32;font-weight:700;text-decoration:underline;font-size:12px">Visitor guide &amp; species list &rarr;</a>
          </div>`
        );
        marker.addTo(remGroup);
        if (r.slug === focusRemnantSlug) marker.openPopup();
      }
      remGroup.addTo(map);
      layersRef.current.remnants = remGroup;
    }

    init();
    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const l = layersRef.current;
    if (!map) return;
    if (l.historic) {
      if (showHistoric && !map.hasLayer(l.historic)) l.historic.addTo(map);
      if (!showHistoric && map.hasLayer(l.historic)) map.removeLayer(l.historic);
    }
    if (l.remnants) {
      if (showRemnants && !map.hasLayer(l.remnants)) l.remnants.addTo(map);
      if (!showRemnants && map.hasLayer(l.remnants)) map.removeLayer(l.remnants);
    }
    if (l.trails) {
      if (showTrails && !map.hasLayer(l.trails)) l.trails.addTo(map);
      if (!showTrails && map.hasLayer(l.trails)) map.removeLayer(l.trails);
    }
  }, [showHistoric, showRemnants, showTrails]);

  useEffect(() => {
    const map = mapRef.current;
    const l = layersRef.current;
    if (!map || !l.satellite || !l.osm) return;
    if (basemap === 'satellite') {
      if (map.hasLayer(l.osm)) map.removeLayer(l.osm);
      if (!map.hasLayer(l.satellite)) l.satellite.addTo(map);
    } else {
      if (map.hasLayer(l.satellite)) map.removeLayer(l.satellite);
      if (!map.hasLayer(l.osm)) l.osm.addTo(map);
    }
  }, [basemap]);

  return (
    <div className="rounded-2xl overflow-hidden border border-mist-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-canopy-950 text-mist-100 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showHistoric}
              onChange={(e) => setShowHistoric(e.target.checked)}
              className="accent-emerald-400"
            />
            <span className="inline-block w-2.5 h-2.5 rounded-sm bg-emerald-400/70 border border-emerald-300" />
            Historic 75,000 ha Extent
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showRemnants}
              onChange={(e) => setShowRemnants(e.target.checked)}
              className="accent-emerald-400"
            />
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-fern-500 border border-white" />
            Surviving Remnants ({remnants.length})
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showTrails}
              onChange={(e) => setShowTrails(e.target.checked)}
              className="accent-amber-400"
            />
            <span className="inline-block w-3 h-1 bg-amber-400 rounded" />
            Hiking Trails ({trails.length})
          </label>
        </div>

        <div className="flex items-center gap-1 bg-white/10 rounded-lg p-0.5">
          <button
            type="button"
            onClick={() => setBasemap('satellite')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
              basemap === 'satellite' ? 'bg-fern-500 text-canopy-950' : 'text-mist-100/80 hover:text-white'
            }`}
          >
            Satellite
          </button>
          <button
            type="button"
            onClick={() => setBasemap('topo')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
              basemap === 'topo' ? 'bg-fern-500 text-canopy-950' : 'text-mist-100/80 hover:text-white'
            }`}
          >
            Street / Topo
          </button>
        </div>
      </div>

      <div ref={containerRef} className={`w-full ${heightClass} z-0`} />
    </div>
  );
}
