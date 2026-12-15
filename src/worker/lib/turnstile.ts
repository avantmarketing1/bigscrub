/**
 * Server-side Cloudflare Turnstile validation (optional graceful bypass when secret is not configured yet)
 */
export async function verifyTurnstileToken(
  token: string | undefined,
  secret: string | undefined,
  remoteIp: string | null
): Promise<{ ok: boolean; reason?: string }> {
  // If Turnstile secret hasn't been configured yet on the Worker, fall back to honeypot/rate checks
  if (!secret || !secret.trim()) {
    return { ok: true };
  }
  if (!token || !token.trim()) {
    return { ok: false, reason: 'Please complete the human verification check.' };
  }

  const form = new URLSearchParams();
  form.set('secret', secret.trim());
  form.set('response', token.trim());
  if (remoteIp) form.set('remoteip', remoteIp);

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
    });
    if (!res.ok) return { ok: false, reason: 'Verification service unavailable.' };
    const data = (await res.json()) as { success?: boolean };
    return data.success ? { ok: true } : { ok: false, reason: 'Bot verification failed. Please retry.' };
  } catch {
    return { ok: false, reason: 'Verification network error.' };
  }
}
