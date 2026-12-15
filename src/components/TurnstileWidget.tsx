import React, { useEffect, useRef, useState } from 'react';

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      theme?: 'light' | 'dark' | 'auto';
      callback: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
    }
  ) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<void> | null = null;
let cachedSiteKey: string | null = null;

async function fetchSiteKey(): Promise<string> {
  if (cachedSiteKey !== null) return cachedSiteKey;
  try {
    const res = await fetch('/api/public-config');
    if (res.ok) {
      const data = (await res.json()) as { turnstile_site_key?: string };
      cachedSiteKey = (data.turnstile_site_key || '').trim();
      return cachedSiteKey;
    }
  } catch {}
  cachedSiteKey = '';
  return '';
}

function loadTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-cf-turnstile]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.setAttribute('data-cf-turnstile', '1');
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Cloudflare Turnstile'));
    document.head.appendChild(script);
  });

  return scriptPromise;
}

interface Props {
  action: 'sighting' | 'lead' | 'contact';
  onToken: (token: string) => void;
  resetCounter: number;
  theme?: 'dark' | 'light' | 'auto';
}

export default function TurnstileWidget({ action, onToken, resetCounter, theme = 'auto' }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [siteKey, setSiteKey] = useState<string | null>(cachedSiteKey);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    fetchSiteKey().then((k) => {
      if (active) setSiteKey(k);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;
    const activeSiteKey = siteKey;
    let cancelled = false;

    async function mount() {
      try {
        await loadTurnstileScript();
        if (cancelled || !window.turnstile || !containerRef.current) return;

        if (widgetIdRef.current) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {}
          widgetIdRef.current = null;
        }

        const resolvedTheme =
          theme === 'auto'
            ? document.documentElement.classList.contains('dark')
              ? 'dark'
              : 'light'
            : theme;

        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: activeSiteKey,
          action,
          theme: resolvedTheme,
          callback: (tok) => {
            setErrorMsg('');
            onToken(tok);
          },
          'expired-callback': () => {
            onToken('');
          },
          'error-callback': () => {
            onToken('');
            setErrorMsg('Verification widget encountered an issue. Please reload or retry.');
          },
        });
      } catch {
        if (!cancelled) setErrorMsg('Unable to load human verification widget.');
      }
    }

    mount();

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {}
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, action, theme]);

  // Reset single-use token after every form submission attempt
  useEffect(() => {
    if (resetCounter === 0) return;
    onToken('');
    if (widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {}
    }
  }, [resetCounter]);

  if (siteKey === '') {
    return null;
  }

  return (
    <div className="my-1">
      <div ref={containerRef} className="min-h-[65px]" />
      {errorMsg && <p className="mt-1 text-xs text-rose-400">{errorMsg}</p>}
    </div>
  );
}
