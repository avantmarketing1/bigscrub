import React, { useEffect, useRef, useState } from 'react';
import type { RemnantRecord, TrailRecord } from '../data/types';

interface Props {
  remnants: RemnantRecord[];
  trails: TrailRecord[];
  focusRemnantSlug?: string;
  focusTrailSlug?: string;
  heightClass?: string;
}

type BasemapId = 'arcgis/imagery' | 'arcgis/outdoor' | 'arcgis/dark-gray' | 'arcgis/topographic';

declare global {
  interface Window {
    $arcgis?: {
      import: <T = any>(modulePath: string) => Promise<T>;
    };
    esriConfig?: {
      apiKey?: string;
    };
  }
}

let arcgisLoadPromise: Promise<void> | null = null;

function loadArcGisSdk(apiKey: string): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (apiKey) {
    window.esriConfig = { ...(window.esriConfig || {}), apiKey };
  }
  if (window.$arcgis) return Promise.resolve();
  if (arcgisLoadPromise) return arcgisLoadPromise;

  arcgisLoadPromise = new Promise<void>((resolve, reject) => {
    const existingCss = document.querySelector('link[data-arcgis-css]');
    if (!existingCss) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://js.arcgis.com/5.2/esri/themes/dark/main.css';
      link.setAttribute('data-arcgis-css', '1');
      document.head.appendChild(link);
    }

    const script = document.createElement('script');
    script.type = 'module';
    script.src = 'https://js.arcgis.com/5.2/';
    script.async = true;
    script.onload = () => {
      // Wait briefly for global $arcgis to attach if module initializes asynchronously
      const start = Date.now();
      const poll = () => {
        if (window.$arcgis) return resolve();
        if (Date.now() - start > 8000) return reject(new Error('ArcGIS SDK failed to initialize'));
        setTimeout(poll, 60);
      };
      poll();
    };
    script.onerror = () => reject(new Error('Failed to load ArcGIS Maps SDK 5.2'));
    document.head.appendChild(script);
  });

  return arcgisLoadPromise;
}

export default function BigScrubMap({
  remnants,
  trails,
  focusRemnantSlug,
  focusTrailSlug,
  heightClass = 'h-[560px]',
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<any>(null);
  const mapRef = useRef<any>(null);
  const layersRef = useRef<{ historic?: any; polygons?: any; points?: any; trails?: any }>({});
  const apiKeyRef = useRef<string>('');

  const [mode, setMode] = useState<'2d' | '3d'>('2d');
  const [basemap, setBasemap] = useState<BasemapId>('arcgis/imagery');
  const [showHistoric, setShowHistoric] = useState(true);
  const [showPolygons, setShowPolygons] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function buildView() {
      if (!containerRef.current) return;
      setLoading(true);
      setErrMsg('');

      try {
        // 1. Fetch referrer-locked ArcGIS API key from our Cloudflare Worker
        if (!apiKeyRef.current) {
          const cfgRes = await fetch('/api/map-config').catch(() => null);
          if (cfgRes?.ok) {
            const cfg = (await cfgRes.json()) as { arcgis_api_key?: string };
            apiKeyRef.current = cfg.arcgis_api_key || '';
          }
        }
        if (cancelled) return;

        // 2. Load latest ArcGIS Maps SDK 5.2
        await loadArcGisSdk(apiKeyRef.current);
        if (cancelled || !window.$arcgis || !containerRef.current) return;

        const [
          esriConfig,
          ArcGISMap,
          MapView,
          SceneView,
          GeoJSONLayer,
          GraphicsLayer,
          Graphic,
        ] = await Promise.all([
          window.$arcgis.import('@arcgis/core/config.js'),
          window.$arcgis.import('@arcgis/core/Map.js'),
          window.$arcgis.import('@arcgis/core/views/MapView.js'),
          window.$arcgis.import('@arcgis/core/views/SceneView.js'),
          window.$arcgis.import('@arcgis/core/layers/GeoJSONLayer.js'),
          window.$arcgis.import('@arcgis/core/layers/GraphicsLayer.js'),
          window.$arcgis.import('@arcgis/core/Graphic.js'),
        ]);

        if (cancelled || !containerRef.current) return;

        if (apiKeyRef.current) {
          esriConfig.apiKey = apiKeyRef.current;
        }

        // Clean up previous view if switching 2D <-> 3D
        if (viewRef.current) {
          viewRef.current.destroy();
          viewRef.current = null;
        }

        const effectiveBasemap = apiKeyRef.current
          ? basemap
          : basemap === 'arcgis/imagery'
            ? 'hybrid'
            : basemap === 'arcgis/dark-gray'
              ? 'dark-gray-vector'
              : 'topo-vector';

        // 1. Historic 75,000 ha Big Scrub Extent Polygon
        const historicLayer = new GeoJSONLayer({
          url: '/data/historic-big-scrub.geojson',
          title: 'Historic 75,000 ha Big Scrub Extent',
          visible: showHistoric,
          renderer: {
            type: 'simple',
            symbol: {
              type: 'simple-fill',
              color: [47, 112, 88, 0.18],
              outline: {
                color: [110, 231, 183, 0.85],
                width: 2,
                style: 'dash',
              },
            },
          },
          popupTemplate: {
            title: '{name}',
            content:
              '<p style="margin:0;line-height:1.5">Pre-1840s continuous lowland subtropical rainforest on Tweed Volcano red basalt soils. Today <strong>&lt;1%</strong> survives in scattered fragments.</p>',
          },
        });

        // 2. Exact Surveyed Reserve Boundary Polygons (OSM / NSW NPWS)
        const polygonsLayer = new GeoJSONLayer({
          url: '/data/remnant-polygons.geojson',
          title: 'Surveyed Big Scrub Reserve Boundaries',
          visible: showPolygons,
          renderer: {
            type: 'unique-value',
            field: 'public_access',
            defaultSymbol: {
              type: 'simple-fill',
              color: [52, 211, 153, 0.34],
              outline: { color: [167, 243, 208, 1], width: 2.2 },
            },
            uniqueValueInfos: [
              {
                value: 'open',
                symbol: {
                  type: 'simple-fill',
                  color: [52, 211, 153, 0.36],
                  outline: { color: [110, 231, 183, 1], width: 2.2 },
                },
              },
              {
                value: 'restricted',
                symbol: {
                  type: 'simple-fill',
                  color: [245, 158, 11, 0.32],
                  outline: { color: [252, 211, 77, 1], width: 2.2 },
                },
              },
            ],
          },
          popupTemplate: {
            title: '{name}',
            content:
              '<p style="margin:0 0 8px">Surveyed Big Scrub protected reserve boundary.</p><a href="/visit/{slug}" style="color:#6ee7b7;font-weight:700;text-decoration:underline">Open Visitor Guide &amp; Species List &rarr;</a>',
          },
        });

        // 3. Real Surveyed OSM Walking Trails Layer
        const trailsLayer = new GeoJSONLayer({
          url: focusTrailSlug ? `/data/trails/${focusTrailSlug}.geojson` : '/data/all-trails.geojson',
          title: 'Surveyed Big Scrub Hiking Trails',
          visible: showTrails,
          renderer: {
            type: 'simple',
            symbol: {
              type: 'simple-line',
              color: focusTrailSlug ? [251, 191, 36, 1] : [251, 191, 36, 0.92],
              width: focusTrailSlug ? 4 : 2.8,
            },
          },
          popupTemplate: {
            title: '{name}',
            content:
              '<p style="margin:0 0 8px">Surveyed rainforest walking track.</p><a href="/trails/{slug}" style="color:#fcd34d;font-weight:700;text-decoration:underline">Open Trail Guide &amp; GPX Download &rarr;</a>',
          },
        });

        // 4. Interactive Remnant Markers (All 13 Verified Locations)
        const pointsLayer = new GraphicsLayer({ title: 'Big Scrub Remnants', visible: showPolygons });
        for (const r of remnants) {
          const isOpen = r.public_access === 'open';
          const isFocused = r.slug === focusRemnantSlug;
          pointsLayer.add(
            new Graphic({
              geometry: { type: 'point', longitude: r.lng, latitude: r.lat },
              symbol: {
                type: 'simple-marker',
                style: 'circle',
                color: isOpen ? [16, 185, 129, 0.95] : [217, 119, 6, 0.95],
                size: isFocused ? '14px' : '10px',
                outline: { color: [255, 255, 255, 1], width: isFocused ? 2.5 : 1.8 },
              },
              attributes: {
                name: r.name,
                suburb: r.suburb,
                lga: r.lga,
                area_ha: r.area_ha,
                access_label: isOpen ? 'Public Access' : 'Conservation Sanctuary',
                summary: r.summary,
                slug: r.slug,
              },
              popupTemplate: {
                title: '{name}',
                content: `
                  <div style="font-size:13px;line-height:1.5">
                    <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#6ee7b7;font-weight:700;margin-bottom:4px">{access_label} · {area_ha} ha</div>
                    <div style="opacity:0.8;margin-bottom:6px">{suburb} ({lga})</div>
                    <p style="margin:0 0 10px">{summary}</p>
                    <a href="/visit/{slug}" style="color:#6ee7b7;font-weight:700;text-decoration:underline">Open Visitor Guide &amp; Species List &rarr;</a>
                  </div>
                `,
              },
            })
          );
        }

        layersRef.current = {
          historic: historicLayer,
          polygons: polygonsLayer,
          points: pointsLayer,
          trails: trailsLayer,
        };

        const map = new ArcGISMap({
          basemap: effectiveBasemap,
          ...(mode === '3d' ? { ground: 'world-elevation' } : {}),
          layers: [historicLayer, polygonsLayer, trailsLayer, pointsLayer],
        });
        mapRef.current = map;

        const focusRem = focusRemnantSlug ? remnants.find((r) => r.slug === focusRemnantSlug) : null;
        const focusTr = focusTrailSlug ? trails.find((t) => t.slug === focusTrailSlug) : null;
        const center: [number, number] = focusTr
          ? [focusTr.trailhead_lng, focusTr.trailhead_lat]
          : focusRem
            ? [focusRem.lng, focusRem.lat]
            : [153.44, -28.73];
        const zoom = focusTr ? 15 : focusRem ? 15 : 10;

        const view =
          mode === '3d'
            ? new SceneView({
                container: containerRef.current,
                map,
                camera: {
                  position: {
                    longitude: center[0],
                    latitude: center[1] - (focusRem || focusTr ? 0.02 : 0.24),
                    z: focusRem || focusTr ? 1800 : 18500,
                  },
                  tilt: 54,
                  heading: 0,
                },
                popup: { dockEnabled: false },
              })
            : new MapView({
                container: containerRef.current,
                map,
                center,
                zoom,
                popup: { dockEnabled: false },
              });

        viewRef.current = view;

        await view.when();
        if (cancelled) return;

        // If viewing a specific trail, zoom cleanly to its exact surveyed OSM geometry extent!
        if (focusTrailSlug) {
          trailsLayer.when(async () => {
            try {
              const ext = await trailsLayer.queryExtent();
              if (ext?.extent && !cancelled) {
                view.goTo(ext.extent.expand(1.4), { duration: 700 }).catch(() => {});
              }
            } catch {}
          });
        }

        setLoading(false);
      } catch (err: any) {
        if (!cancelled) {
          setErrMsg(err?.message || 'Unable to load ArcGIS map.');
          setLoading(false);
        }
      }
    }

    buildView();

    return () => {
      cancelled = true;
      if (viewRef.current) {
        viewRef.current.destroy();
        viewRef.current = null;
      }
    };
  }, [mode, focusRemnantSlug, focusTrailSlug]);

  // Live basemap switcher without rebuilding the view!
  useEffect(() => {
    if (!mapRef.current) return;
    const effective = apiKeyRef.current
      ? basemap
      : basemap === 'arcgis/imagery'
        ? 'hybrid'
        : basemap === 'arcgis/dark-gray'
          ? 'dark-gray-vector'
          : 'topo-vector';
    mapRef.current.basemap = effective;
  }, [basemap]);

  // Live layer toggles
  useEffect(() => {
    const l = layersRef.current;
    if (l.historic) l.historic.visible = showHistoric;
    if (l.polygons) l.polygons.visible = showPolygons;
    if (l.points) l.points.visible = showPolygons;
    if (l.trails) l.trails.visible = showTrails;
  }, [showHistoric, showPolygons, showTrails]);

  return (
    <div className="rounded-2xl overflow-hidden border border-mist-200 bg-canopy-950 shadow-sm">
      {/* Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-canopy-950 text-mist-100 text-xs border-b border-white/10">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showHistoric}
              onChange={(e) => setShowHistoric(e.target.checked)}
              className="accent-emerald-400"
            />
            <span className="inline-block w-2.5 h-2.5 rounded-sm bg-emerald-400/50 border border-emerald-300 border-dashed" />
            Historic 75,000 ha
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showPolygons}
              onChange={(e) => setShowPolygons(e.target.checked)}
              className="accent-emerald-400"
            />
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 border border-white" />
            Surveyed Remnants ({remnants.length})
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showTrails}
              onChange={(e) => setShowTrails(e.target.checked)}
              className="accent-amber-400"
            />
            <span className="inline-block w-3 h-1 bg-amber-400 rounded" />
            OSM Hiking Trails ({trails.length})
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 2D / 3D Terrain Switcher */}
          <div className="flex items-center gap-0.5 bg-white/10 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setMode('2d')}
              className={`px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                mode === '2d' ? 'bg-fern-500 text-canopy-950' : 'text-mist-100/80 hover:text-white'
              }`}
            >
              2D Map
            </button>
            <button
              type="button"
              onClick={() => setMode('3d')}
              className={`px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                mode === '3d' ? 'bg-fern-500 text-canopy-950' : 'text-mist-100/80 hover:text-white'
              }`}
            >
              3D Terrain
            </button>
          </div>

          {/* ArcGIS Basemap Styles v2 Selector */}
          <select
            aria-label="ArcGIS Basemap Style"
            value={basemap}
            onChange={(e) => setBasemap(e.target.value as BasemapId)}
            className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-xs text-white cursor-pointer"
          >
            <option value="arcgis/imagery" className="bg-canopy-950 text-white">ArcGIS Imagery + Labels</option>
            <option value="arcgis/outdoor" className="bg-canopy-950 text-white">ArcGIS Outdoor Topo</option>
            <option value="arcgis/dark-gray" className="bg-canopy-950 text-white">ArcGIS Dark Canvas</option>
            <option value="arcgis/topographic" className="bg-canopy-950 text-white">ArcGIS Topographic</option>
          </select>
        </div>
      </div>

      {/* ArcGIS 5.2 Canvas */}
      <div className={`relative w-full ${heightClass}`}>
        <div ref={containerRef} className="w-full h-full" />
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-canopy-950/85 text-mist-100 text-sm">
            Loading ArcGIS Maps 5.2 ({mode === '3d' ? '3D World Elevation Terrain' : 'Satellite & Surveyed Boundaries'})...
          </div>
        )}
        {errMsg && (
          <div className="absolute inset-0 flex items-center justify-center bg-canopy-950/90 text-rose-200 text-sm p-6 text-center">
            {errMsg}
          </div>
        )}
      </div>
    </div>
  );
}
