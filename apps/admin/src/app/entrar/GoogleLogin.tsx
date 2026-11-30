'use client';

/**
 * "Entrar com Google" no painel: o botão oficial do Google Identity Services. O Google devolve
 * o token de identidade (`credential`) e a ação do servidor o entrega à API, que confere e
 * só deixa entrar quem tem um perfil do painel. O endereço do painel precisa estar nas
 * "Origens JavaScript autorizadas" do cliente Web no Google Cloud (docs/deploy.md).
 */
import { useEffect, useRef, useState, useTransition } from 'react';

import { Alert } from '@/components/ui';

import { loginWithGoogle } from './actions';

type GoogleId = {
  initialize: (options: Record<string, unknown>) => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
};

const SCRIPT = 'https://accounts.google.com/gsi/client';
const googleId = () => (window as unknown as { google?: { accounts?: { id?: GoogleId } } }).google?.accounts?.id;

function loadGoogle(): Promise<GoogleId> {
  return new Promise((resolve, reject) => {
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
    script.onerror = () => reject(new Error('Google indisponível'));
    document.head.appendChild(script);
  });
}

export function GoogleLogin({ clientId }: { clientId: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    loadGoogle()
      .then((id) => {
        if (cancelled || !host.current) return;
        id.initialize({
          client_id: clientId,
          callback: ({ credential }: { credential?: string }) => {
            if (!credential) return setMessage('Não deu para entrar com Google. Tente de novo.');
            setMessage(undefined);
            startTransition(async () => {
              const state = await loginWithGoogle(credential);
              if (state?.message) setMessage(state.message);
            });
          },
          ux_mode: 'popup',
          auto_select: false,
          use_fedcm_for_button: true,
        });
        host.current.innerHTML = '';
        id.renderButton(host.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
          width: Math.min(400, Math.max(200, host.current.offsetWidth || 320)),
          locale: 'pt-BR',
        });
      })
      .catch(() => {
        if (!cancelled) setMessage('Não deu para carregar o botão do Google. Confira a conexão.');
      });
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  return (
    <div className="flex flex-col gap-3">
      {message ? <Alert tone="error">{message}</Alert> : null}
      <div ref={host} aria-busy={pending} className={`min-h-11 w-full ${pending ? 'pointer-events-none opacity-60' : ''}`} />
      {pending ? <p className="text-sm text-graphite-500" role="status">Entrando…</p> : null}
    </div>
  );
}
