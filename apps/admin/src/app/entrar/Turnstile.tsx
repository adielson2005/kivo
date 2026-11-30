'use client';

/**
 * Widget do Cloudflare Turnstile. Quase sempre se resolve sozinho; o token vale uma vez só,
 * então o formulário remonta o widget (troca a `key`) depois de cada tentativa.
 */
import { useEffect, useRef } from 'react';

type TurnstileApi = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (widgetId: string) => void;
};

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading: Promise<TurnstileApi> | null = null;

const api = () => (window as unknown as { turnstile?: TurnstileApi }).turnstile;

function loadTurnstile(): Promise<TurnstileApi> {
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const ready = api();
    if (ready) return resolve(ready);
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => {
      const loaded = api();
      if (loaded) resolve(loaded);
      else reject(new Error('Captcha indisponível'));
    };
    script.onerror = () => {
      loading = null;
      reject(new Error('Captcha indisponível'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

export function Turnstile({ siteKey, onToken }: { siteKey: string; onToken: (token: string | null) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const handler = useRef(onToken);
  useEffect(() => {
    handler.current = onToken;
  });

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let widget: string | null = null;
    let gone = false;
    loadTurnstile()
      .then((turnstile) => {
        if (gone) return;
        widget = turnstile.render(element, {
          sitekey: siteKey,
          language: 'pt-br',
          size: 'flexible',
          callback: (token: string) => handler.current(token),
          'expired-callback': () => handler.current(null),
          'error-callback': () => handler.current(null),
        });
      })
      .catch(() => handler.current(null));
    return () => {
      gone = true;
      if (widget) api()?.remove(widget);
    };
  }, [siteKey]);

  return <div ref={host} className="min-h-[65px] w-full" data-testid="captcha" />;
}
