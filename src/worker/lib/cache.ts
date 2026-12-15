/**
 * Cloudflare Worker Cache API helper — keeps D1 reads & R2 reads tiny on Free Tier
 */
export async function withEdgeCache(
  request: Request,
  ttlSeconds: number,
  compute: () => Promise<Response>
): Promise<Response> {
  if (request.method !== 'GET') return compute();

  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(request.url, { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) {
    const hit = new Response(cached.body, cached);
    hit.headers.set('X-BigScrub-Cache', 'HIT');
    return hit;
  }

  const fresh = await compute();
  if (fresh.ok && fresh.status === 200) {
    const toStore = new Response(fresh.clone().body, fresh);
    toStore.headers.set('Cache-Control', `public, max-age=${Math.min(ttlSeconds, 300)}, s-maxage=${ttlSeconds}`);
    toStore.headers.set('X-BigScrub-Cache', 'MISS');
    // Caller can pass waitUntil, or we fire-and-forget safely via await when small
    await cache.put(cacheKey, toStore);
    return toStore;
  }
  return fresh;
}
