/**
 * Canonical Cloudflare Turnstile server-side Siteverify helper.
 * Requires success === true, exact expected action, and approved production hostname.
 * Fails closed on network, timeout, or non-2xx responses.
 */
export async function verifyTurnstileToken(params: {
  token: string | undefined;
  secret: string | undefined;
  expectedAction: 'sighting' | 'lead' | 'contact';
  allowedHostnamesCsv: string | undefined;
  remoteIp: string | null;
}): Promise<{ ok: boolean; reason?: string }> {
  const { token, secret, expectedAction, allowedHostnamesCsv, remoteIp } = params;

  // Allow local dev without secret configured
  if (!secret || !secret.trim()) {
    return { ok: true };
  }

  const allowedHostnames = new Set(
    (allowedHostnamesCsv || 'bigscrub.com.au,www.bigscrub.com.au')
      .split(',')
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean)
  );

  if (
    typeof token !== 'string' ||
    token.trim().length === 0 ||
    token.length > 2048 ||
    allowedHostnames.size === 0
  ) {
    return { ok: false, reason: 'Please complete the human verification check before submitting.' };
  }

  const form = new URLSearchParams({
    secret: secret.trim(),
    response: token.trim(),
  });
  if (remoteIp) form.set('remoteip', remoteIp);

  let result: {
    success?: boolean;
    action?: string;
    hostname?: string;
    'error-codes'?: string[];
  };

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: form,
    });
    if (!res.ok) {
      return { ok: false, reason: 'Verification service temporarily unavailable. Please try again.' };
    }
    result = (await res.json()) as typeof result;
  } catch {
    return { ok: false, reason: 'Verification request timed out. Please retry.' };
  }

  const returnedHost = (result.hostname || '').toLowerCase();
  if (
    result.success !== true ||
    result.action !== expectedAction ||
    !allowedHostnames.has(returnedHost)
  ) {
    return { ok: false, reason: 'Bot verification failed. Please tick the verification box and try again.' };
  }

  return { ok: true };
}
