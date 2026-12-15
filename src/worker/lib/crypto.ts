/**
 * Constant-time string comparison using Web Crypto (per Cloudflare Workers best practices)
 */
export async function timingSafeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const hashA = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(a)));
  const hashB = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(b)));
  if (hashA.byteLength !== hashB.byteLength) return false;
  let diff = 0;
  for (let i = 0; i < hashA.byteLength; i++) {
    diff |= hashA[i] ^ hashB[i];
  }
  return diff === 0;
}
