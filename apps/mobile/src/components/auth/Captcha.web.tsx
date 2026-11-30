/**
 * Captcha na web: o widget do Cloudflare Turnstile, carregado só quando a API pede
 * (`code: "captcha_required"`). Quase sempre se resolve sozinho, sem quebra-cabeça; o token
 * vai para a API junto com o login ou o cadastro e vale uma vez só. A página precisa liberar
 * challenges.cloudflare.com na CSP (vercel.json, render.yaml).
 */
import { type ComponentRef, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import type { CaptchaProps } from './Captcha';

export type { CaptchaProps } from './Captcha';

export const captchaSupported = true;

type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (widgetId: string) => void;
};

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading: Promise<Turnstile> | null = null;

const turnstile = () => (window as unknown as { turnstile?: Turnstile }).turnstile;

function loadTurnstile(): Promise<Turnstile> {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const ready = turnstile();
    if (ready) return resolve(ready);
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => {
      const api = turnstile();
      if (api) resolve(api);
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

export function Captcha({ siteKey, onToken, testID }: CaptchaProps) {
  const host = useRef<ComponentRef<typeof View>>(null);
  const handler = useRef(onToken);
  useEffect(() => {
    handler.current = onToken;
  });

  useEffect(() => {
    const element = host.current as unknown as HTMLElement | null;
    if (!element || !siteKey) return;
    let widget: string | null = null;
    let gone = false;
    loadTurnstile()
      .then((api) => {
        if (gone) return;
        widget = api.render(element, {
          sitekey: siteKey,
          language: 'pt-br',
          theme: 'auto',
          size: 'flexible',
          callback: (token: string) => handler.current(token),
          'expired-callback': () => handler.current(null),
          'error-callback': () => handler.current(null),
        });
      })
      .catch(() => handler.current(null));
    return () => {
      gone = true;
      if (widget) turnstile()?.remove(widget);
    };
  }, [siteKey]);

  return <View ref={host} style={styles.box} testID={testID} />;
}

const styles = StyleSheet.create({ box: { minHeight: 65, width: '100%' } });
