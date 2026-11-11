/**
 * Catálogo do servidor: o que foi publicado no painel chega ao app por aqui.
 *
 * - O app manda a versão que já tem; se nada mudou, o servidor responde só isso.
 * - Quando muda, cada item passa pelas regras de formato antes de valer (content/live), e a
 *   diferença para o conteúdo instalado fica guardada neste aparelho (store/catalog) — na
 *   próxima abertura, sem internet, o app já mostra o que foi publicado.
 * - Sem conexão, ou com o servidor fora do ar, nada muda: vale o que já estava guardado.
 * - Sem API configurada (como no APK de prévia), o app usa só o conteúdo instalado.
 *
 * Conferido ao abrir o app e ao voltar para ele (no máximo uma vez a cada 10 minutos).
 */
import { AppState } from 'react-native';

import {
  applyCatalog,
  bundleFingerprint,
  type CatalogItem,
  type CatalogRef,
  isCatalogRef,
  trimCatalog,
} from '@/content/live';
import { useCatalog } from '@/store/catalog';

import { request } from './api';
import { apiEnabled } from './config';

const CHECK_EVERY_MS = 10 * 60_000;

/** updated: chegou conteúdo novo · same: nada mudou · offline: não deu para conferir · off: sem API. */
export type CatalogSync = 'updated' | 'same' | 'offline' | 'off';

type CatalogResponse = { version: string; changed: boolean; items: CatalogItem[]; withdrawn: CatalogRef[] };

/** A resposta tem a forma esperada? (Um servidor errado no endereço não pode bagunçar o conteúdo.) */
function readResponse(value: unknown): CatalogResponse | null {
  const body = value as Partial<CatalogResponse> | null;
  if (!body || typeof body.version !== 'string' || typeof body.changed !== 'boolean') return null;
  if (!Array.isArray(body.items) || !Array.isArray(body.withdrawn)) return null;
  return {
    version: body.version,
    changed: body.changed,
    // Só o que o app usa: tipo, id e dados (o resto da resposta não precisa ser guardado).
    items: (body.items as unknown[])
      .filter(isCatalogRef)
      .map((item) => ({ kind: item.kind, ref: item.ref, data: (item as CatalogItem).data })),
    withdrawn: (body.withdrawn as unknown[]).filter(isCatalogRef).map(({ kind, ref }) => ({ kind, ref })),
  };
}

async function check(now: Date): Promise<CatalogSync> {
  if (!apiEnabled()) return 'off';
  const stored = useCatalog.getState();
  const bundle = bundleFingerprint();
  // App atualizado com outro conteúdo: a diferença guardada foi calculada com o antigo — baixa tudo de novo.
  const have = stored.bundle === bundle ? stored.version : null;

  let response: CatalogResponse | null;
  try {
    response = readResponse(await request('/api/v1/content/catalog', { query: have ? { have } : undefined }));
  } catch {
    return 'offline';
  }
  if (!response) return 'offline';
  if (!response.changed) {
    stored.touch(now);
    return 'same';
  }
  const catalog = trimCatalog(response);
  stored.save(response.version, bundle, catalog, now);
  applyCatalog(catalog);
  return 'updated';
}

let checking: Promise<CatalogSync> | null = null;

/** Confere o catálogo agora (uma conferência por vez; chamadas simultâneas esperam a mesma). */
export function syncCatalog(now = new Date()): Promise<CatalogSync> {
  checking ??= check(now).finally(() => {
    checking = null;
  });
  return checking;
}

/**
 * Liga a conferência do catálogo (no começo do app). Sem API configurada, não faz nada.
 * Devolve a função que desliga (usada nos testes e ao desmontar).
 */
export function startCatalogSync(): () => void {
  if (!apiEnabled()) return () => undefined;
  const appState = AppState.addEventListener('change', (state) => {
    if (state !== 'active') return;
    const { checkedAt } = useCatalog.getState();
    if (!checkedAt || Date.now() - Date.parse(checkedAt) >= CHECK_EVERY_MS) void syncCatalog();
  });
  void syncCatalog();
  return () => appState.remove();
}
