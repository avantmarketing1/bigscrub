import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { withEdgeCache } from './lib/cache';
import { verifyTurnstileToken } from './lib/turnstile';
import { timingSafeEqual } from './lib/crypto';

type WorkerBindings = Cloudflare.Env & {
  TURNSTILE_SECRET_KEY?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_HOSTNAMES?: string;
  ADMIN_PASSWORD?: string;
  ARCGIS_API_KEY?: string;
};

const app = new Hono<{ Bindings: WorkerBindings }>();

// Redirect www.bigscrub.com.au -> canonical https://bigscrub.com.au (301)
app.use('*', async (c, next) => {
  const url = new URL(c.req.url);
  if (url.hostname === 'www.bigscrub.com.au') {
    url.hostname = 'bigscrub.com.au';
    url.protocol = 'https:';
    return c.redirect(url.toString(), 301);
  }
  await next();
});

app.use('/api/*', cors({ origin: ['https://bigscrub.com.au', 'http://localhost:4321', 'http://localhost:8787'] }));

// ═══════════════════════════════════════════════════════════════════════
// 1. STREAMED R2 MEDIA PROXY WITH IMMUTABLE EDGE CACHE (/media/*)
// ═══════════════════════════════════════════════════════════════════════
app.get('/media/*', async (c) => {
  const key = c.req.path.replace(/^\/media\//, '');
  if (!key || key.includes('..')) {
    return c.text('Invalid media key', 400);
  }

  return withEdgeCache(c.req.raw, 31536000, async () => {
    const obj = await c.env.MEDIA.get(key);
    if (!obj) {
      return new Response('Media not found', { status: 404 });
    }
    const headers = new Headers();
    obj.writeHttpMetadata(headers);
    headers.set('etag', obj.httpEtag);
    if (!headers.get('content-type')) {
      headers.set('content-type', key.endsWith('.webp') ? 'image/webp' : 'application/octet-stream');
    }
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
    return new Response(obj.body, { status: 200, headers });
  });
});

// ═══════════════════════════════════════════════════════════════════════
// 1b. SAFE PUBLIC CONFIG ENDPOINTS (Map & Turnstile Public Site Key)
// ═══════════════════════════════════════════════════════════════════════
app.get('/api/map-config', async (c) => {
  return c.json(
    {
      arcgis_api_key: (c.env.ARCGIS_API_KEY || '').trim(),
      sdk_version: '5.2',
    },
    200,
    {
      'Cache-Control': 'private, max-age=300',
    }
  );
});

app.get('/api/public-config', async (c) => {
  return c.json(
    {
      turnstile_site_key: (c.env.TURNSTILE_SITE_KEY || '').trim(),
    },
    200,
    {
      'Cache-Control': 'public, max-age=300',
    }
  );
});

// ═══════════════════════════════════════════════════════════════════════
// 2. SPECIES SEARCH & MULTI-FACET DIRECTORY API (/api/species)
// ═══════════════════════════════════════════════════════════════════════
function sanitizeFtsQuery(raw: string): string {
  const tokens = raw
    .replace(/["'*:^(){}\[\]\\;]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .slice(0, 6);
  if (tokens.length === 0) return '';
  return tokens.map((t) => `${t}*`).join(' AND ');
}

app.get('/api/species', async (c) => {
  return withEdgeCache(c.req.raw, 3600, async () => {
    const url = new URL(c.req.url);
    const q = (url.searchParams.get('q') || '').trim();
    const kingdom = (url.searchParams.get('kingdom') || '').trim();
    const group = (url.searchParams.get('group') || '').trim();
    const family = (url.searchParams.get('family') || '').trim();
    const letter = (url.searchParams.get('letter') || '').trim().toUpperCase().slice(0, 1);
    const sort = (url.searchParams.get('sort') || 'featured').trim();
    const status = (url.searchParams.get('status') || '').trim();
    const stratum = (url.searchParams.get('stratum') || '').trim();
    const remnant = (url.searchParams.get('remnant') || '').trim();
    const bushFood = url.searchParams.get('bushfood') === '1';
    const koalaTree = url.searchParams.get('koala') === '1';
    const threatenedOnly = url.searchParams.get('threatened') === '1';
    const endemicOnly = url.searchParams.get('endemic') === '1';
    const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') || '36', 10) || 36, 1), 100);
    const offset = Math.max(parseInt(url.searchParams.get('offset') || '0', 10) || 0, 0);

    const where: string[] = [];
    const params: unknown[] = [];
    let ftsJoin = '';

    const ftsQuery = sanitizeFtsQuery(q);
    if (ftsQuery) {
      ftsJoin = 'INNER JOIN species_fts fts ON fts.rowid = s.id';
      where.push('species_fts MATCH ?');
      params.push(ftsQuery);
    }

    if (kingdom && ['plantae', 'animalia', 'fungi'].includes(kingdom)) {
      where.push('s.kingdom = ?');
      params.push(kingdom);
    }
    if (group) {
      where.push('s.taxon_group = ?');
      params.push(group);
    }
    if (family) {
      where.push('s.family = ?');
      params.push(family);
    }
    if (letter && /^[A-Z]$/.test(letter)) {
      where.push('UPPER(SUBSTR(s.common_name, 1, 1)) = ?');
      params.push(letter);
    }
    if (status) {
      where.push('s.nsw_status = ?');
      params.push(status);
    }
    if (threatenedOnly) {
      where.push("s.nsw_status IN ('Vulnerable', 'Endangered', 'Critically Endangered')");
    }
    if (endemicOnly) {
      where.push('s.is_big_scrub_endemic = 1');
    }
    if (stratum) {
      where.push('fl.stratum = ?');
      params.push(stratum);
    }
    if (bushFood) {
      where.push('fl.is_bush_food = 1');
    }
    if (koalaTree) {
      where.push('fl.is_koala_food_tree = 1');
    }
    if (remnant) {
      // Enforce NSW BioNet geoprivacy: exclude sensitive-location species from remnant-specific queries
      where.push(
        's.is_sensitive_location = 0 AND EXISTS (SELECT 1 FROM remnant_species rs INNER JOIN remnants r ON r.id = rs.remnant_id WHERE rs.species_id = s.id AND r.slug = ?)'
      );
      params.push(remnant);
    }

    const orderBy =
      sort === 'az'
        ? 's.common_name ASC'
        : sort === 'za'
          ? 's.common_name DESC'
          : sort === 'scientific'
            ? 's.scientific_name ASC'
            : sort === 'status'
              ? `CASE s.nsw_status WHEN 'Critically Endangered' THEN 0 WHEN 'Endangered' THEN 1 WHEN 'Vulnerable' THEN 2 WHEN 'Near Threatened' THEN 3 ELSE 4 END ASC, s.common_name ASC`
              : 's.is_keystone DESC, s.common_name ASC';

    const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const baseJoins = `
      FROM species s
      ${ftsJoin}
      LEFT JOIN species_flora_traits fl ON fl.species_id = s.id
      LEFT JOIN species_fauna_traits fa ON fa.species_id = s.id
    `;

    const countRow = await c.env.DB.prepare(`SELECT COUNT(*) AS total ${baseJoins} ${whereClause}`)
      .bind(...params)
      .first<{ total: number }>();

    const rows = await c.env.DB.prepare(
      `SELECT
        s.id, s.slug, s.scientific_name, s.common_name, s.kingdom, s.taxon_group, s.family,
        s.nsw_status, s.epbc_status, s.is_big_scrub_endemic, s.is_keystone, s.is_sensitive_location,
        s.summary, s.shop_bridge_slug, s.consulting_bridge_slug,
        fl.stratum, fl.succession_stage, fl.height_m, fl.myrtle_rust_risk, fl.is_koala_food_tree, fl.is_bush_food,
        fa.activity_pattern, fa.diet_guild,
        (SELECT r2_key_thumb FROM species_media m WHERE m.species_id = s.id AND m.qa_status = 'approved' ORDER BY m.sort_order ASC LIMIT 1) AS thumb_key,
        (SELECT photographer_name FROM species_media m WHERE m.species_id = s.id AND m.qa_status = 'approved' ORDER BY m.sort_order ASC LIMIT 1) AS photographer_name,
        (SELECT license_code FROM species_media m WHERE m.species_id = s.id AND m.qa_status = 'approved' ORDER BY m.sort_order ASC LIMIT 1) AS license_code
      ${baseJoins}
      ${whereClause}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?`
    )
      .bind(...params, limit, offset)
      .all();

    return Response.json({
      total: countRow?.total || 0,
      limit,
      offset,
      media_base: c.env.MEDIA_URL,
      items: rows.results || [],
    });
  });
});

app.get('/api/species/:slug', async (c) => {
  const slug = c.req.param('slug');
  return withEdgeCache(c.req.raw, 3600, async () => {
    const sp = await c.env.DB.prepare('SELECT * FROM species WHERE slug = ?').bind(slug).first<Record<string, unknown>>();
    if (!sp) return Response.json({ error: 'Species not found' }, { status: 404 });

    const [flora, fauna, media, relOut, relIn, remnants] = await Promise.all([
      c.env.DB.prepare('SELECT * FROM species_flora_traits WHERE species_id = ?').bind(sp.id).first(),
      c.env.DB.prepare('SELECT * FROM species_fauna_traits WHERE species_id = ?').bind(sp.id).first(),
      c.env.DB.prepare(
        "SELECT * FROM species_media WHERE species_id = ? AND qa_status = 'approved' ORDER BY sort_order ASC"
      )
        .bind(sp.id)
        .all(),
      c.env.DB.prepare(
        `SELECT sr.relationship_type, sr.notes, t.slug, t.common_name, t.scientific_name, t.taxon_group
         FROM species_relationships sr INNER JOIN species t ON t.id = sr.target_species_id
         WHERE sr.source_species_id = ?`
      )
        .bind(sp.id)
        .all(),
      c.env.DB.prepare(
        `SELECT sr.relationship_type, sr.notes, s.slug, s.common_name, s.scientific_name, s.taxon_group
         FROM species_relationships sr INNER JOIN species s ON s.id = sr.source_species_id
         WHERE sr.target_species_id = ?`
      )
        .bind(sp.id)
        .all(),
      c.env.DB.prepare(
        `SELECT r.slug, r.name, r.suburb, r.public_access
         FROM remnant_species rs INNER JOIN remnants r ON r.id = rs.remnant_id
         WHERE rs.species_id = ?`
      )
        .bind(sp.id)
        .all(),
    ]);

    return Response.json({
      species: sp,
      flora: flora || null,
      fauna: fauna || null,
      media: media.results || [],
      relationships_outgoing: relOut.results || [],
      relationships_incoming: relIn.results || [],
      // Enforce sensitive location geoprivacy
      remnants: sp.is_sensitive_location
        ? [{ slug: 'protected', name: 'Protected Big Scrub Remnants (Exact Location Generalized)', suburb: 'Northern Rivers NSW', public_access: 'restricted' }]
        : remnants.results || [],
      media_base: c.env.MEDIA_URL,
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════
// 3. INTERACTIVE BIG SCRUB PROPERTY REGEN MATCHER (/api/regen/match)
// ═══════════════════════════════════════════════════════════════════════
interface RegenMatchInput {
  landform?: string;
  soil?: string;
  goal?: string;
  frost?: string;
  myrtle_safe?: boolean;
  suburb?: string;
}

interface RegenMatchRow {
  slug: string;
  scientific_name: string;
  common_name: string;
  family: string;
  nsw_status: string;
  summary: string;
  is_keystone: number;
  stratum: string;
  succession_stage: string;
  landforms_json: string;
  soils_json: string;
  frost_tolerance: string | null;
  height_m: number;
  spacing_min_m: number;
  spacing_max_m: number;
  growth_rate: string;
  myrtle_rust_risk: string;
  is_koala_food_tree: number;
  is_bush_food: number;
  canopy_regen_slug: string | null;
  thumb_key: string | null;
}

app.post('/api/regen/match', async (c) => {
  let body: RegenMatchInput;
  try {
    body = await c.req.json<RegenMatchInput>();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }

  const landform = body.landform || 'mid_slope';
  const soil = body.soil || 'krasnozem_basalt';
  const goal = body.goal || 'rainforest_core';
  const frost = body.frost || 'light';
  const myrtleSafe = Boolean(body.myrtle_safe);

  const rows = await c.env.DB.prepare(
    `SELECT
      s.slug, s.scientific_name, s.common_name, s.family, s.nsw_status, s.summary, s.is_keystone,
      fl.stratum, fl.succession_stage, fl.landforms_json, fl.soils_json, fl.frost_tolerance,
      fl.height_m, fl.spacing_min_m, fl.spacing_max_m, fl.growth_rate, fl.myrtle_rust_risk,
      fl.is_koala_food_tree, fl.is_bush_food, fl.canopy_regen_slug,
      (SELECT r2_key_thumb FROM species_media m WHERE m.species_id = s.id AND m.qa_status = 'approved' ORDER BY m.sort_order ASC LIMIT 1) AS thumb_key
    FROM species s
    INNER JOIN species_flora_traits fl ON fl.species_id = s.id
    WHERE s.kingdom = 'plantae'`
  ).all<RegenMatchRow>();

  const scored = (rows.results || [])
    .map((r) => {
      let score = 0;
      const landforms: string[] = JSON.parse(r.landforms_json || '[]');
      const soils: string[] = JSON.parse(r.soils_json || '[]');

      if (landforms.includes(landform)) score += 35;
      if (soils.includes(soil)) score += 30;
      if (r.is_keystone) score += 8;

      if (myrtleSafe && ['high', 'critical'].includes(r.myrtle_rust_risk)) {
        score -= 50;
      } else if (myrtleSafe && r.myrtle_rust_risk === 'none') {
        score += 10;
      }

      if (frost === 'heavy') {
        if (['hardy', 'tolerant', 'moderate'].includes((r.frost_tolerance || '').toLowerCase())) score += 12;
        else if ((r.frost_tolerance || '').toLowerCase().includes('sensitive')) score -= 20;
      }

      if (goal === 'koala_corridor' && r.is_koala_food_tree) score += 45;
      if (goal === 'bush_food' && r.is_bush_food) score += 40;
      if (goal === 'creek_stabilisation' && (landforms.includes('riparian') || r.stratum === 'groundcover')) score += 25;
      if (goal === 'bird_habitat' && (r.summary.toLowerCase().includes('fig') || r.summary.toLowerCase().includes('dove') || r.summary.toLowerCase().includes('bird'))) score += 22;
      if (goal === 'rainforest_core' && ['pioneer', 'secondary', 'climax'].includes(r.succession_stage)) score += 10;

      return { ...r, score };
    })
    .filter((r) => r.score >= 30)
    .sort((a, b) => b.score - a.score);

  // Pick a balanced multi-strata mix (Emergent/Canopy + Midstorey + Understorey/Groundcover/Vine)
  const pickByStrata = (strata: string[], maxCount: number) =>
    scored.filter((s) => strata.includes(s.stratum)).slice(0, maxCount);

  const selected = [
    ...pickByStrata(['emergent'], 2),
    ...pickByStrata(['canopy'], 3),
    ...pickByStrata(['midstorey'], 3),
    ...pickByStrata(['understorey', 'groundcover', 'vine'], 2),
  ];

  const uniqueSlugs = new Set<string>();
  const finalList = selected.filter((item) => {
    if (uniqueSlugs.has(item.slug)) return false;
    uniqueSlugs.add(item.slug);
    return true;
  });

  // Top up to 10 if needed
  for (const cand of scored) {
    if (finalList.length >= 10) break;
    if (!uniqueSlugs.has(cand.slug)) {
      uniqueSlugs.add(cand.slug);
      finalList.push(cand);
    }
  }

  const canopyUrl = `/go/canopy-regen?from=regen-matcher&landform=${encodeURIComponent(landform)}&soil=${encodeURIComponent(soil)}&goal=${encodeURIComponent(goal)}`;
  const consultingHint =
    goal === 'koala_corridor'
      ? { label: 'Need a Lismore Koala Plan of Management (KPoM)?', href: '/go/consulting-kpom?from=regen-matcher' }
      : { label: 'Need a Council-ready Vegetation Management Plan (VMP)?', href: '/go/consulting-vmp?from=regen-matcher' };

  return c.json({
    matched_count: scored.length,
    preview: finalList.map((item) => ({
      slug: item.slug,
      common_name: item.common_name,
      scientific_name: item.scientific_name,
      stratum: item.stratum,
      succession_stage: item.succession_stage,
      height_m: item.height_m,
      spacing_min_m: item.spacing_min_m,
      spacing_max_m: item.spacing_max_m,
      myrtle_rust_risk: item.myrtle_rust_risk,
      is_koala_food_tree: Boolean(item.is_koala_food_tree),
      is_bush_food: Boolean(item.is_bush_food),
      thumb_url: item.thumb_key ? `${c.env.MEDIA_URL}/${item.thumb_key}` : null,
      score: item.score,
    })),
    canopy_cta_url: canopyUrl,
    consulting_hint: consultingHint,
  });
});

// ═══════════════════════════════════════════════════════════════════════
// 4. TRAILS & LIVE ALERTS API (/api/trails)
// ═══════════════════════════════════════════════════════════════════════
app.get('/api/trails', async (c) => {
  return withEdgeCache(c.req.raw, 600, async () => {
    const rows = await c.env.DB.prepare(
      `SELECT t.*, r.slug AS remnant_slug, r.name AS remnant_name, r.suburb
       FROM trails t LEFT JOIN remnants r ON r.id = t.remnant_id
       ORDER BY t.distance_km ASC`
    ).all();
    return Response.json({ trails: rows.results || [] });
  });
});

// ═══════════════════════════════════════════════════════════════════════
// 5. COMMUNITY SIGHTINGS (GEOPRIVACY + TURNSTILE) (/api/sightings)
// ═══════════════════════════════════════════════════════════════════════
app.get('/api/sightings', async (c) => {
  return withEdgeCache(c.req.raw, 300, async () => {
    const rows = await c.env.DB.prepare(
      `SELECT
        sg.id, sg.observed_on, sg.observer_name, sg.notes, sg.suburb_or_area, sg.species_name_free,
        sp.slug AS species_slug, sp.common_name, sp.scientific_name, sp.taxon_group, sp.nsw_status, sp.is_sensitive_location,
        r.slug AS remnant_slug, r.name AS remnant_name
      FROM sightings sg
      LEFT JOIN species sp ON sp.id = sg.species_id
      LEFT JOIN remnants r ON r.id = sg.remnant_id
      WHERE sg.status = 'approved'
      ORDER BY sg.observed_on DESC, sg.id DESC
      LIMIT 40`
    ).all<Record<string, any>>();

    // Enforce NSW Sensitive Species Geoprivacy
    const sanitized = (rows.results || []).map((row) => ({
      ...row,
      remnant_name: row.is_sensitive_location ? 'Big Scrub Bioregion (Location Protected)' : row.remnant_name,
      suburb_or_area: row.is_sensitive_location ? 'Northern Rivers NSW' : row.suburb_or_area,
    }));

    return Response.json({ sightings: sanitized });
  });
});

app.post('/api/sightings', async (c) => {
  let body: Record<string, string>;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid request body' }, 400);
  }

  // Honeypot anti-spam trap
  if (body.website && body.website.trim().length > 0) {
    return c.json({ ok: true, message: 'Thank you for your sighting submission.' });
  }

  const tsCheck = await verifyTurnstileToken({
    token: body['cf-turnstile-response'] || body.turnstile_token,
    secret: c.env.TURNSTILE_SECRET_KEY,
    expectedAction: 'sighting',
    allowedHostnamesCsv: c.env.TURNSTILE_HOSTNAMES,
    remoteIp: c.req.header('CF-Connecting-IP') || null,
  });
  if (!tsCheck.ok) {
    return c.json({ error: tsCheck.reason || 'Verification failed' }, 403);
  }

  const observerName = (body.observer_name || '').trim().slice(0, 80);
  const observedOn = (body.observed_on || '').trim().slice(0, 20);
  const notes = (body.notes || '').trim().slice(0, 600);
  const speciesSlug = (body.species_slug || '').trim();
  const speciesFree = (body.species_name || '').trim().slice(0, 120);
  const remnantSlug = (body.remnant_slug || '').trim();
  const suburb = (body.suburb || '').trim().slice(0, 80);

  if (!observerName || (!speciesSlug && !speciesFree) || !observedOn) {
    return c.json({ error: 'Please provide your name, the species spotted, and the date.' }, 400);
  }

  const sp = speciesSlug
    ? await c.env.DB.prepare('SELECT id FROM species WHERE slug = ?').bind(speciesSlug).first<{ id: number }>()
    : null;
  const rem = remnantSlug
    ? await c.env.DB.prepare('SELECT id FROM remnants WHERE slug = ?').bind(remnantSlug).first<{ id: number }>()
    : null;

  await c.env.DB.prepare(
    `INSERT INTO sightings (species_id, species_name_free, remnant_id, suburb_or_area, observer_name, observed_on, notes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`
  )
    .bind(sp?.id ?? null, speciesFree || null, rem?.id ?? null, suburb || null, observerName, observedOn, notes || null)
    .run();

  return c.json({
    ok: true,
    message: 'Sighting submitted! Our team verifies all records (and protects threatened species locations) before publishing.',
  });
});

// ═══════════════════════════════════════════════════════════════════════
// 6. LEAD MAGNET CAPTURE + OPTIONAL FTF FUNNEL SYNC (/api/leads)
// ═══════════════════════════════════════════════════════════════════════
app.post('/api/leads', async (c) => {
  let body: Record<string, string>;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }

  if (body.website && body.website.trim().length > 0) {
    return c.json({ ok: true, download_url: '/regeneration/checklist' });
  }

  const tsCheck = await verifyTurnstileToken({
    token: body['cf-turnstile-response'] || body.turnstile_token,
    secret: c.env.TURNSTILE_SECRET_KEY,
    expectedAction: 'lead',
    allowedHostnamesCsv: c.env.TURNSTILE_HOSTNAMES,
    remoteIp: c.req.header('CF-Connecting-IP') || null,
  });
  if (!tsCheck.ok) {
    return c.json({ error: tsCheck.reason || 'Verification failed' }, 403);
  }

  const email = (body.email || '').trim().toLowerCase();
  const firstName = (body.first_name || '').trim().slice(0, 60);
  const postcode = (body.postcode || '').trim().slice(0, 10);
  const landownerType = (body.landowner_type || 'rural_landowner').trim().slice(0, 40);
  const rawMagnet = (body.lead_magnet || 'big-scrub-regen').trim().slice(0, 60);
  const leadMagnet = rawMagnet === 'big-scrub-regen-checklist' || rawMagnet === 'big-scrub-regen-guide' ? 'big-scrub-regen' : rawMagnet;
  const sourcePath = (body.source_path || '/regeneration').trim().slice(0, 140);

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: 'Please enter a valid email address.' }, 400);
  }

  const inserted = await c.env.DB.prepare(
    `INSERT INTO leads (email, first_name, postcode, landowner_type, lead_magnet, source_path)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(email, firstName || null, postcode || null, landownerType, leadMagnet, sourcePath)
    .run();

  const leadId = inserted.meta?.last_row_id;
  let downloadUrl: string | null = null;

  // Private Worker-to-Worker Service Binding into fieldtoforest-site (/api/funnel/subscribe)
  // Routes directly to the 'big-scrub-regen' lead magnet managed in Field to Forest /admin.
  if (c.env.FTF_SITE) {
    const visitorIp = c.req.header('CF-Connecting-IP') || '';
    const visitorUa = c.req.header('User-Agent') || 'Mozilla/5.0 BigScrubLeadSync';
    const payload: Record<string, string> = {
      email,
      first_name: firstName,
      lead_magnet: leadMagnet,
      tag: 'big-scrub-regen',
      utm_source: 'bigscrub',
      utm_medium: 'lead_magnet',
      utm_campaign: leadMagnet,
      utm_content: postcode ? `${sourcePath}|${postcode}` : sourcePath,
      ref: `${c.env.SITE_URL}${sourcePath}`,
    };
    if (!firstName) payload.email_only = '1';

    try {
      const ftfRes = await c.env.FTF_SITE.fetch('https://fieldtoforestfarm.com.au/api/funnel/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'User-Agent': visitorUa,
          Referer: `${c.env.SITE_URL}${sourcePath}`,
          ...(visitorIp ? { 'X-Forwarded-For': visitorIp } : {}),
        },
        body: JSON.stringify(payload),
      });
      if (ftfRes.ok) {
        const ftfData = (await ftfRes.json().catch(() => ({}))) as { downloadUrl?: string };
        if (ftfData.downloadUrl) {
          downloadUrl = ftfData.downloadUrl.startsWith('http')
            ? ftfData.downloadUrl
            : `${c.env.FTF_URL.replace(/\/+$/, '')}${ftfData.downloadUrl}`;
        }
        if (leadId) {
          c.executionCtx.waitUntil(
            c.env.DB.prepare('UPDATE leads SET synced_to_ftf = 1 WHERE id = ?').bind(leadId).run().catch(() => {})
          );
        }
      }
    } catch {
      // Do not fail the user's request if downstream email sync is temporarily unavailable
    }
  }

  return c.json({
    ok: true,
    message: 'Sent! Check your inbox for the 5-Year Big Scrub Planting & Weed Control Checklist (or download it instantly below).',
    download_url: downloadUrl,
    canopy_url: `/go/canopy-regen?from=${encodeURIComponent(leadMagnet)}`,
  });
});

// ═══════════════════════════════════════════════════════════════════════
// 6b. CONTACT FORM (TURNSTILE + D1 + PRIVATE SERVICE BINDING TO FTF SES)
// ═══════════════════════════════════════════════════════════════════════
app.post('/api/contact', async (c) => {
  let body: Record<string, string>;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid request body.' }, 400);
  }

  // Silent honeypot check
  if (body.website && body.website.trim()) {
    return c.json({ ok: true, message: 'Thanks for reaching out!' });
  }

  const tsCheck = await verifyTurnstileToken({
    token: body['cf-turnstile-response'] || body.turnstile_token,
    secret: c.env.TURNSTILE_SECRET_KEY,
    expectedAction: 'contact',
    allowedHostnamesCsv: c.env.TURNSTILE_HOSTNAMES,
    remoteIp: c.req.header('CF-Connecting-IP') || null,
  });
  if (!tsCheck.ok) {
    return c.json({ error: tsCheck.reason || 'Verification failed. Please complete the human check.' }, 403);
  }

  const name = (body.name || '').replace(/<[^>]*>/g, '').trim().slice(0, 80);
  const email = (body.email || '').trim().toLowerCase();
  const topic = (body.topic || 'General Enquiry').replace(/<[^>]*>/g, '').trim().slice(0, 100) || 'General Enquiry';
  const postcode = (body.postcode || '').replace(/<[^>]*>/g, '').trim().slice(0, 40);
  const message = (body.message || '').replace(/<[^>]*>/g, '').trim().slice(0, 4000);

  if (!name) return c.json({ error: 'Please enter your name.' }, 400);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 190) {
    return c.json({ error: 'Please enter a valid email address.' }, 400);
  }
  if (message.length < 5) {
    return c.json({ error: 'Please enter a message before sending.' }, 400);
  }

  const inserted = await c.env.DB.prepare(
    `INSERT INTO contact_messages (name, email, topic, postcode, message)
     VALUES (?, ?, ?, ?, ?)`
  )
    .bind(name, email, topic, postcode || null, message)
    .run();

  const rowId = inserted.meta?.last_row_id;

  // Forward via private Service Binding to fieldtoforest-site (/api/funnel/contact)
  // Reuses existing AWS SES email delivery + Field to Forest Admin Contact Inbox (zero AWS secrets needed here!)
  if (c.env.FTF_SITE) {
    const visitorIp = c.req.header('CF-Connecting-IP') || '';
    const visitorUa = c.req.header('User-Agent') || 'Mozilla/5.0 BigScrubContact';
    const enrichedMessage = [
      postcode ? `Suburb / Postcode: ${postcode}` : null,
      'Source: https://bigscrub.com.au/contact',
      '',
      message,
    ]
      .filter((line) => line !== null)
      .join('\n');

    try {
      const ftfRes = await c.env.FTF_SITE.fetch('https://fieldtoforestfarm.com.au/api/funnel/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'User-Agent': visitorUa,
          Referer: `${c.env.SITE_URL}/contact`,
          ...(visitorIp ? { 'X-Forwarded-For': visitorIp } : {}),
        },
        body: JSON.stringify({
          name,
          email,
          subject: `[BigScrub.com.au] ${topic}`,
          message: enrichedMessage,
        }),
      });
      if (ftfRes.ok && rowId) {
        c.executionCtx.waitUntil(
          c.env.DB.prepare('UPDATE contact_messages SET synced_to_ftf = 1 WHERE id = ?').bind(rowId).run().catch(() => {})
        );
      }
    } catch {
      // Message is already safely persisted in bigscrub-db even if downstream notify temporarily fails
    }
  }

  return c.json({
    ok: true,
    message: `Thanks, ${name}! Your message has been sent. We'll reply to ${email} shortly.`,
  });
});

// ═══════════════════════════════════════════════════════════════════════
// 7. ZERO-LATENCY OUTBOUND ATTRIBUTION REDIRECTS (/go/:target)
// ═══════════════════════════════════════════════════════════════════════
const REDIRECT_TARGETS: Record<string, { path: string; campaign: string; promo?: boolean }> = {
  canopy: { path: '/rainforest', campaign: 'canopy_ecosystem' },
  'canopy-regen': { path: '/rainforest', campaign: 'canopy_regen_planner' },
  consulting: { path: '/consulting', campaign: 'consulting_hub' },
  'consulting-vmp': { path: '/consulting/vmp', campaign: 'consulting_vmp' },
  'consulting-kpom': { path: '/consulting/kpom', campaign: 'consulting_kpom' },
  'consulting-ossm': { path: '/consulting/ossm', campaign: 'consulting_ossm' },
  'consulting-see': { path: '/consulting/see', campaign: 'consulting_see' },
  'consulting-secp': { path: '/consulting/secp', campaign: 'consulting_secp' },
  shop: { path: '/shop', campaign: 'farm_shop', promo: true },
  'shop-macadamia': { path: '/shop?section=fruit-and-nuts', campaign: 'shop_macadamia', promo: true },
  'shop-mushrooms': { path: '/shop?section=mushrooms', campaign: 'shop_mushrooms', promo: true },
};

app.get('/go/:target', async (c) => {
  const targetKey = c.req.param('target');
  const def = REDIRECT_TARGETS[targetKey] || REDIRECT_TARGETS.canopy;
  const reqUrl = new URL(c.req.url);
  const from = reqUrl.searchParams.get('from') || c.req.header('Referer') || 'direct';
  const speciesSlug = reqUrl.searchParams.get('species') || '';

  const dest = new URL(def.path, c.env.FTF_URL);
  dest.searchParams.set('utm_source', 'bigscrub');
  dest.searchParams.set('utm_medium', 'referral');
  dest.searchParams.set('utm_campaign', def.campaign);
  if (speciesSlug) dest.searchParams.set('utm_content', speciesSlug);
  if (speciesSlug && targetKey === 'canopy-regen') dest.searchParams.set('highlight', speciesSlug);
  if (def.promo && c.env.SHOP_PROMO_CODE) dest.searchParams.set('promo', c.env.SHOP_PROMO_CODE);

  // Non-blocking D1 attribution logging via executionCtx.waitUntil
  c.executionCtx.waitUntil(
    c.env.DB.prepare('INSERT INTO funnel_clicks (target_key, source_path, species_slug) VALUES (?, ?, ?)')
      .bind(targetKey, from.slice(0, 180), speciesSlug.slice(0, 80) || null)
      .run()
      .catch(() => {})
  );

  c.header('X-Robots-Tag', 'noindex, nofollow');
  return c.redirect(dest.toString(), 302);
});

// ═══════════════════════════════════════════════════════════════════════
// 8. DYNAMIC XML SITEMAPS (/sitemap.xml, /sitemap-pages.xml, /sitemap-collections.xml, /sitemap-species.xml)
// ═══════════════════════════════════════════════════════════════════════
const SITEMAP_COLLECTION_SLUGS = [
  'plants',
  'animals',
  'fungi',
  'trees',
  'shrubs',
  'vines',
  'ferns',
  'orchids',
  'palms',
  'groundcovers',
  'birds',
  'mammals',
  'reptiles',
  'frogs',
  'invertebrates',
  'threatened',
  'bush-food',
  'koala-trees',
];

const SITEMAP_STRATA = ['emergent', 'canopy', 'midstorey', 'understorey', 'groundcover', 'vine', 'epiphyte'];

function slugifyFamily(fam: string): string {
  return fam
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

app.get('/sitemap.xml', async (c) => {
  const origin = c.env.SITE_URL;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${origin}/sitemap-pages.xml</loc></sitemap>
  <sitemap><loc>${origin}/sitemap-collections.xml</loc></sitemap>
  <sitemap><loc>${origin}/sitemap-species.xml</loc></sitemap>
</sitemapindex>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
});

app.get('/sitemap-pages.xml', async (c) => {
  return withEdgeCache(c.req.raw, 86400, async () => {
    const origin = c.env.SITE_URL;
    const staticPaths = [
      '',
      '/history',
      '/importance',
      '/maps',
      '/visit',
      '/trails',
      '/regeneration',
      '/regeneration/weeds',
      '/regeneration/vmp-and-grants',
      '/species',
      '/sightings',
      '/about',
      '/contact',
    ];
    const [rems, trs] = await Promise.all([
      c.env.DB.prepare('SELECT slug FROM remnants').all<{ slug: string }>(),
      c.env.DB.prepare('SELECT slug FROM trails').all<{ slug: string }>(),
    ]);
    const urls = [
      ...staticPaths.map((p) => `${origin}${p}`),
      ...(rems.results || []).map((r) => `${origin}/visit/${r.slug}`),
      ...(trs.results || []).map((t) => `${origin}/trails/${t.slug}`),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq></url>`).join('\n')}
</urlset>`;
    return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
  });
});

app.get('/sitemap-collections.xml', async (c) => {
  return withEdgeCache(c.req.raw, 86400, async () => {
    const origin = c.env.SITE_URL;
    const [rems, fams] = await Promise.all([
      c.env.DB.prepare('SELECT slug FROM remnants ORDER BY slug ASC').all<{ slug: string }>(),
      c.env.DB.prepare("SELECT family FROM species WHERE family IS NOT NULL AND family != '' AND family != 'Unknown' GROUP BY family HAVING COUNT(*) >= 2 ORDER BY family ASC").all<{ family: string }>(),
    ]);
    const familySlugs = Array.from(new Set((fams.results || []).map((f) => slugifyFamily(f.family)).filter(Boolean)));
    const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
    const urls = [
      ...SITEMAP_COLLECTION_SLUGS.map((s) => `${origin}/species/${s}`),
      ...SITEMAP_STRATA.map((st) => `${origin}/species/stratum/${st}`),
      ...(rems.results || []).map((r) => `${origin}/species/reserve/${r.slug}`),
      ...familySlugs.map((fs) => `${origin}/species/family/${fs}`),
      ...letters.map((l) => `${origin}/species/a-z/${l}`),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq></url>`).join('\n')}
</urlset>`;
    return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
  });
});

app.get('/sitemap-species.xml', async (c) => {
  return withEdgeCache(c.req.raw, 86400, async () => {
    const origin = c.env.SITE_URL;
    const rows = await c.env.DB.prepare('SELECT slug, updated_at FROM species ORDER BY slug ASC').all<{
      slug: string;
      updated_at: string;
    }>();
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${(rows.results || [])
  .map((r) => `  <url><loc>${origin}/species/${r.slug}</loc><lastmod>${(r.updated_at || '').slice(0, 10)}</lastmod></url>`)
  .join('\n')}
</urlset>`;
    return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
  });
});

// ═══════════════════════════════════════════════════════════════════════
// 9. PROTECTED ADMIN API (/api/admin/*)
// ═══════════════════════════════════════════════════════════════════════
async function requireAdmin(c: any): Promise<boolean> {
  const configured = c.env.ADMIN_PASSWORD;
  if (!configured) return false;
  const auth = c.req.header('Authorization') || '';
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!token) return false;
  return timingSafeEqual(token, configured);
}

app.get('/api/admin/stats', async (c) => {
  if (!(await requireAdmin(c))) return c.json({ error: 'Unauthorized' }, 401);
  const [speciesCount, leadsCount, pendingSightings, clicks] = await Promise.all([
    c.env.DB.prepare('SELECT COUNT(*) AS n FROM species').first<{ n: number }>(),
    c.env.DB.prepare('SELECT COUNT(*) AS n FROM leads').first<{ n: number }>(),
    c.env.DB.prepare("SELECT * FROM sightings WHERE status = 'pending' ORDER BY id DESC LIMIT 30").all(),
    c.env.DB.prepare(
      'SELECT target_key, COUNT(*) AS clicks FROM funnel_clicks GROUP BY target_key ORDER BY clicks DESC'
    ).all(),
  ]);
  return c.json({
    species_count: speciesCount?.n || 0,
    leads_count: leadsCount?.n || 0,
    pending_sightings: pendingSightings.results || [],
    funnel_clicks: clicks.results || [],
  });
});

app.post('/api/admin/sightings/:id', async (c) => {
  if (!(await requireAdmin(c))) return c.json({ error: 'Unauthorized' }, 401);
  const id = Number(c.req.param('id'));
  const { status } = await c.req.json<{ status: 'approved' | 'rejected' }>();
  if (!['approved', 'rejected'].includes(status)) return c.json({ error: 'Invalid status' }, 400);
  await c.env.DB.prepare('UPDATE sightings SET status = ? WHERE id = ?').bind(status, id).run();
  return c.json({ ok: true });
});

app.post('/api/admin/trails/:slug/alert', async (c) => {
  if (!(await requireAdmin(c))) return c.json({ error: 'Unauthorized' }, 401);
  const slug = c.req.param('slug');
  const { level, text } = await c.req.json<{ level: 'open' | 'caution' | 'closed'; text: string }>();
  if (!['open', 'caution', 'closed'].includes(level)) return c.json({ error: 'Invalid level' }, 400);
  await c.env.DB.prepare(
    "UPDATE trails SET current_alert_level = ?, current_alert_text = ?, alert_updated_at = datetime('now') WHERE slug = ?"
  )
    .bind(level, (text || '').slice(0, 300), slug)
    .run();
  return c.json({ ok: true });
});

// ═══════════════════════════════════════════════════════════════════════
// 10. FALLBACK TO STATIC ASSETS WITH CANONICAL 301s & DYNAMIC FILTER SEO
// ═══════════════════════════════════════════════════════════════════════
const KINGDOM_CANON_PATH: Record<string, string> = {
  plantae: '/species/plants',
  animalia: '/species/animals',
  fungi: '/species/fungi',
};

const GROUP_CANON_PATH: Record<string, string> = {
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

const FILTER_KEYS_FOR_CANONICAL = [
  'bushfood',
  'family',
  'group',
  'kingdom',
  'koala',
  'letter',
  'page',
  'remnant',
  'stratum',
  'threatened',
] as const;

function humanizeSlug(s: string): string {
  return s
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

app.all('*', async (c) => {
  const reqUrl = new URL(c.req.url);
  const origin = c.env.SITE_URL.replace(/\/+$/, '');

  // 1. Canonicalize trailing slashes on /species/... (301)
  if (reqUrl.pathname.length > 1 && reqUrl.pathname.endsWith('/')) {
    const trimmed = reqUrl.pathname.replace(/\/+$/, '');
    return c.redirect(`${origin}${trimmed}${reqUrl.search}`, 301);
  }

  // 2. Canonicalize legacy single-facet query URLs on /species (e.g. /species?kingdom=fungi -> 301 /species/fungi)
  if (reqUrl.pathname === '/species' && reqUrl.searchParams.size > 0) {
    const sp = reqUrl.searchParams;
    const activeFacets = FILTER_KEYS_FOR_CANONICAL.filter((k) => {
      const v = (sp.get(k) || '').trim();
      return v.length > 0 && !(k === 'page' && v === '1');
    });
    const hasSearchOrSort = Boolean((sp.get('q') || '').trim() || (sp.get('sort') || '').trim());

    if (activeFacets.length === 1 && !hasSearchOrSort) {
      const only = activeFacets[0];
      const val = (sp.get(only) || '').trim();
      let dest: string | null = null;
      if (only === 'kingdom' && KINGDOM_CANON_PATH[val.toLowerCase()]) dest = KINGDOM_CANON_PATH[val.toLowerCase()];
      else if (only === 'group' && GROUP_CANON_PATH[val.toLowerCase()]) dest = GROUP_CANON_PATH[val.toLowerCase()];
      else if (only === 'remnant') dest = `/species/reserve/${encodeURIComponent(val.toLowerCase())}`;
      else if (only === 'family') dest = `/species/family/${slugifyFamily(val)}`;
      else if (only === 'stratum' && SITEMAP_STRATA.includes(val.toLowerCase())) dest = `/species/stratum/${val.toLowerCase()}`;
      else if (only === 'letter' && /^[a-zA-Z]$/.test(val)) dest = `/species/a-z/${val.toLowerCase()}`;
      else if (only === 'bushfood' && val === '1') dest = '/species/bush-food';
      else if (only === 'koala' && val === '1') dest = '/species/koala-trees';
      else if (only === 'threatened' && val === '1') dest = '/species/threatened';

      if (dest) {
        return c.redirect(`${origin}${dest}`, 301);
      }
    }
  }

  let assetRes = await c.env.ASSETS.fetch(c.req.raw);

  // Dynamic fallback for 1-species family URLs (/species/family/<slug>) so every family link works cleanly with canonical SEO
  let dynamicFamilySlug: string | null = null;
  if (assetRes.status === 404 && reqUrl.pathname.startsWith('/species/family/')) {
    const famSlug = reqUrl.pathname.slice('/species/family/'.length).replace(/[^a-z0-9-]/gi, '').toLowerCase();
    if (famSlug) {
      dynamicFamilySlug = famSlug;
      assetRes = await c.env.ASSETS.fetch(new Request(new URL('/species', reqUrl.origin).toString(), c.req.raw));
    }
  }

  // 3. Dynamic Edge SEO Metadata & Canonical Rewriter for combined /species filter URLs or dynamic family fallback
  const ct = assetRes.headers.get('Content-Type') || '';
  if (
    assetRes.status === 200 &&
    ct.includes('text/html') &&
    (reqUrl.pathname === '/species' || reqUrl.pathname.startsWith('/species/')) &&
    (reqUrl.searchParams.size > 0 || dynamicFamilySlug !== null)
  ) {
    const sp = reqUrl.searchParams;
    const normalized = new URLSearchParams();
    for (const key of FILTER_KEYS_FOR_CANONICAL) {
      const raw = (sp.get(key) || (key === 'remnant' ? sp.get('reserve') || '' : '')).trim();
      if (!raw) continue;
      if (key === 'page' && raw === '1') continue;
      normalized.set(key, key === 'letter' ? raw.toUpperCase().slice(0, 1) : raw);
    }

    const qs = normalized.toString();
    const canonicalUrl = `${origin}${reqUrl.pathname}${qs ? `?${qs}` : ''}`;
    const hasFreeTextSearch = Boolean((sp.get('q') || '').trim());

    // Build descriptive dynamic title/description when structured filter query params are present
    const descriptors: string[] = [];
    if (dynamicFamilySlug) descriptors.push(`${humanizeSlug(dynamicFamilySlug)} Family`);
    if (normalized.get('family')) descriptors.push(`${normalized.get('family')} Family`);
    if (normalized.get('stratum')) descriptors.push(`${humanizeSlug(normalized.get('stratum')!)} Stratum`);
    if (normalized.get('remnant')) descriptors.push(`at ${humanizeSlug(normalized.get('remnant')!)}`);
    if (normalized.get('bushfood') === '1') descriptors.push('Bush Food');
    if (normalized.get('koala') === '1') descriptors.push('Koala Food Trees');
    if (normalized.get('threatened') === '1') descriptors.push('Threatened (NSW/EPBC)');
    if (normalized.get('letter')) descriptors.push(`Starting with ${normalized.get('letter')}`);
    if (normalized.get('page')) descriptors.push(`Page ${normalized.get('page')}`);

    const baseLabel =
      reqUrl.pathname === '/species'
        ? 'Big Scrub Native Species'
        : `Big Scrub ${humanizeSlug(reqUrl.pathname.replace(/^\/species\/(reserve|family|stratum|a-z)\//, '').replace(/^\/species\//, ''))}`;

    const dynTitle =
      descriptors.length > 0
        ? `${baseLabel} · ${descriptors.join(' · ')} · Big Scrub Rainforest NSW`
        : null;
    const dynDesc =
      descriptors.length > 0
        ? `Browse peer-verified ${baseLabel.toLowerCase()} filtered by ${descriptors.join(', ')} in North-East NSW's Big Scrub Rainforest.`
        : null;

    let rewriter = new HTMLRewriter()
      .on('link[rel="canonical"]', {
        element(el) {
          el.setAttribute('href', canonicalUrl);
        },
      })
      .on('meta[property="og:url"]', {
        element(el) {
          el.setAttribute('content', canonicalUrl);
        },
      });

    if (dynTitle) {
      rewriter = rewriter
        .on('title', {
          element(el) {
            el.setInnerContent(dynTitle);
          },
        })
        .on('meta[property="og:title"]', {
          element(el) {
            el.setAttribute('content', dynTitle);
          },
        });
    }
    if (dynDesc) {
      rewriter = rewriter
        .on('meta[name="description"]', {
          element(el) {
            el.setAttribute('content', dynDesc);
          },
        })
        .on('meta[property="og:description"]', {
          element(el) {
            el.setAttribute('content', dynDesc);
          },
        });
    }
    if (hasFreeTextSearch) {
      rewriter = rewriter.on('head', {
        element(el) {
          el.append('<meta name="robots" content="noindex,follow" />', { html: true });
        },
      });
    }

    return rewriter.transform(assetRes);
  }

  return assetRes;
});

export default app;
