/**
 * "Continuar com o Google" na web, com a mesma cara do app (GoogleButtonFace).
 *
 * Quem recebe o clique é o botão oficial do Google Identity Services
 * (accounts.google.com/gsi/client), desenhado por cima, invisível e esticado até cobrir o
 * nosso: assim o login continua sendo o do Google (popup/FedCM, token de identidade
 * `credential`, que a API confere), mas a tela fica com o visual do Kivo Lab. A página precisa
 * liberar accounts.google.com na CSP (vercel.json, render.yaml). No Android/iOS, ver
 * GoogleButton.tsx.
 */
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { googleWebClientId } from '@/services/config';

import type { GoogleButtonProps } from './GoogleButton';
import { GoogleButtonFace } from './GoogleButtonFace';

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

export function GoogleButton({ onToken, onError, disabled = false, label = 'Continuar com o Google', testID }: GoogleButtonProps) {
  const host = useRef<ComponentRef<typeof View>>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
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

  // O ponteiro fica sobre o iframe do Google: o "hover" e o "aperto" vêm do contêiner dele.
  useEffect(() => {
    const element = host.current as unknown as HTMLElement | null;
    if (!element) return;
    const enter = () => setHovered(true);
    const leave = () => {
      setHovered(false);
      setPressed(false);
    };
    const down = () => setPressed(true);
    const up = () => setPressed(false);
    // Com o botão do Google no ar, o clique cai dentro do iframe dele e nunca chega aqui. Se
    // chegou, o Google não carregou (sem rede, bloqueador, endereço não autorizado).
    const click = () => {
      const frame = element.querySelector('iframe');
      if (!frame || !frame.offsetWidth) handlers.current.onError('Entrar com Google não está disponível agora. Tente de novo mais tarde.');
    };
    element.addEventListener('mouseenter', enter);
    element.addEventListener('mouseleave', leave);
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointerup', up);
    element.addEventListener('click', click);
    // Clicar no iframe tira o foco da página: quando ela volta, o botão já não está apertado.
    window.addEventListener('blur', up);
    return () => {
      element.removeEventListener('mouseenter', enter);
      element.removeEventListener('mouseleave', leave);
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('click', click);
      window.removeEventListener('blur', up);
    };
  }, []);

  useEffect(() => {
    const clientId = googleWebClientId();
    const { width, height } = box;
    if (!width || !height || !clientId) return;
    let cancelled = false;
    let observer: ResizeObserver | null = null;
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
        const inner = document.createElement('div');
        inner.style.display = 'inline-block';
        inner.style.transformOrigin = '0 0';
        element.appendChild(inner);
        id.renderButton(inner, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: Math.min(400, Math.max(200, Math.round(width))),
          locale: 'pt-BR',
        });
        // O botão do Google tem no máximo 400 × 40 px: esticamos até cobrir o nosso inteiro.
        const fit = () => {
          const w = inner.offsetWidth;
          const h = inner.offsetHeight;
          if (w && h) inner.style.transform = `scale(${width / w}, ${height / h})`;
        };
        observer = new ResizeObserver(fit);
        observer.observe(inner);
        fit();
      })
      .catch(() => {
        if (!cancelled) handlers.current.onError('Não deu para carregar o botão do Google. Confira a conexão.');
      });
    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [box]);

  return (
    <View
      testID={testID}
      style={styles.wrap}
      pointerEvents={disabled ? 'none' : 'auto'}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width !== box.width || height !== box.height) setBox({ width, height });
      }}>
      <GoogleButtonFace label={label} disabled={disabled} hovered={hovered && !disabled} pressed={pressed && !disabled} />
      <View ref={host} style={styles.overlay} accessibilityLabel={label} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative' },
  // Invisível, mas recebe o clique: o clique é do botão do Google, a aparência é a nossa.
  overlay: { ...StyleSheet.absoluteFill, opacity: 0, overflow: 'hidden', cursor: 'pointer' },
});
