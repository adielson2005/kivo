/**
 * "Continuar com o Google" na web: o botão oficial do Google Identity Services
 * (accounts.google.com/gsi/client). Ele devolve o token de identidade (`credential`), que a
 * API confere com o Google. A página precisa liberar accounts.google.com na CSP (vercel.json,
 * render.yaml). No Android/iOS, ver GoogleButton.tsx.
 */
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { googleWebClientId } from '@/services/config';
import { useTheme } from '@/theme/ThemeProvider';

import type { GoogleButtonProps } from './GoogleButton';

export type { GoogleButtonProps } from './GoogleButton';

type CredentialResponse = { credential?: string };
type GoogleId = {
  initialize: (options: Record<string, unknown>) => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
};

const SCRIPT = 'https://accounts.google.com/gsi/client';
let loading: Promise<GoogleId> | null = null;
let initialized = false;
/** O Google chama uma função só (a do initialize): ela repassa para o botão que está na tela. */
let current: ((response: CredentialResponse) => void) | null = null;

const googleId = () => (window as unknown as { google?: { accounts?: { id?: GoogleId } } }).google?.accounts?.id;

function loadGoogle(): Promise<GoogleId> {
  loading ??= new Promise<GoogleId>((resolve, reject) => {
    const ready = googleId();
    if (ready) return resolve(ready);
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => {
      const id = googleId();
      if (id) resolve(id);
      else reject(new Error('Google indisponível'));
    };
    script.onerror = () => {
      loading = null;
      reject(new Error('Google indisponível'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

export function GoogleButton({ onToken, onError, disabled = false, testID }: GoogleButtonProps) {
  const { scheme } = useTheme();
  const host = useRef<ComponentRef<typeof View>>(null);
  const [width, setWidth] = useState(0);
  const handlers = useRef({ onToken, onError });
  useEffect(() => {
    handlers.current = { onToken, onError };
  });

  useEffect(() => {
    current = (response) => {
      if (response.credential) handlers.current.onToken(response.credential);
      else handlers.current.onError('Não deu para entrar com Google agora. Tente de novo.');
    };
    return () => {
      current = null;
    };
  }, []);

  useEffect(() => {
    const clientId = googleWebClientId();
    if (!width || !clientId) return;
    let cancelled = false;
    loadGoogle()
      .then((id) => {
        if (cancelled) return;
        if (!initialized) {
          id.initialize({
            client_id: clientId,
            callback: (response: CredentialResponse) => current?.(response),
            ux_mode: 'popup',
            auto_select: false,
            cancel_on_tap_outside: true,
            use_fedcm_for_button: true,
          });
          initialized = true;
        }
        const element = host.current as unknown as HTMLElement | null;
        if (!element) return;
        element.innerHTML = '';
        id.renderButton(element, {
          type: 'standard',
          theme: scheme === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'center',
          width: Math.min(400, Math.max(200, Math.round(width))),
          locale: 'pt-BR',
        });
      })
      .catch(() => {
        if (!cancelled) handlers.current.onError('Não deu para carregar o botão do Google. Confira a conexão.');
      });
    return () => {
      cancelled = true;
    };
  }, [width, scheme]);

  return (
    <View
      style={[styles.wrap, disabled && styles.disabled]}
      pointerEvents={disabled ? 'none' : 'auto'}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View ref={host} testID={testID} style={styles.host} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  host: { minHeight: 44 },
  disabled: { opacity: 0.5 },
});
