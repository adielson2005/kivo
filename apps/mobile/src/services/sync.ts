/**
 * Sincronização do progresso com a API — offline primeiro.
 *
 * - Cada ação vira um evento com UUID na fila (store/sync), enviada em lotes quando há
 *   conexão: logo depois da ação, ao abrir o app e ao voltar para ele. Sem conexão, tenta
 *   de novo com espera crescente. O servidor ignora eventos repetidos: reenviar é seguro.
 * - Ao entrar numa conta, o progresso de visitante deste aparelho passa para ela; o de outra
 *   conta é apagado daqui (já está guardado no servidor dela). Depois o histórico da conta é
 *   baixado e reproduzido com as mesmas regras (`replayEvents`), mantendo os mesmos ids.
 * - O perfil de estudo (escolhas do onboarding) vai junto: guardado na conta ao terminar o
 *   onboarding e a cada mudança, e trazido de volta ao entrar (services/profile).
 */
import { AppState } from 'react-native';

import { content, levelsOf } from '@/content/live';
import { isUuid, uuidFrom } from '@/lib/id';
import { isoLocal } from '@/lib/time';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { useSession } from '@/store/session';
import { holdWrites } from '@/store/storage';
import { type ServerEvent, useSync } from '@/store/sync';

import { ApiError, authed, OfflineError, SessionExpiredError } from './api';
import { apiEnabled } from './config';
import {
  applyingServerProfile,
  profileRequest,
  profileSnapshot,
  type ServerUser,
  settleProfile,
} from './profile';
import { type HistoryEvent, replayEvents } from './rewards';

const BATCH = 100;
const RETRY_MIN_MS = 15_000;
const RETRY_MAX_MS = 5 * 60_000;
/** Junta ações seguidas (ex.: as respostas de uma aula) num envio só. */
const DEBOUNCE_MS = 1500;
/** Teto do XP-base aceito pela API. Quem decide o valor é o catálogo do servidor; este número só vai junto. */
const MAX_BASE_XP = 50;

export type FlushResult = 'done' | 'offline' | 'expired' | 'error';

let flushing: Promise<FlushResult> | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let retryMs = RETRY_MIN_MS;

function schedule(ms: number) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void flush();
  }, ms);
}

/** Índices dos eventos que o servidor recusou (422), a partir das chaves dos erros. */
function rejected(batch: ServerEvent[], error: ApiError): string[] {
  const ids = new Set<string>();
  for (const key of Object.keys(error.fields)) {
    const index = Number(key.replace(/^events\./, '').split('.')[0]);
    if (Number.isInteger(index) && batch[index]) ids.add(batch[index].id);
  }
  return [...ids];
}

/** Falha de rede ou de sessão num envio: marca o estado e agenda outra tentativa. */
function failed(error: unknown): FlushResult {
  const sync = useSync.getState();
  if (error instanceof SessionExpiredError) {
    sync.setStatus('idle');
    return 'expired';
  }
  const offline = error instanceof OfflineError;
  sync.setStatus(offline ? 'offline' : 'error');
  schedule(retryMs);
  retryMs = Math.min(retryMs * 2, RETRY_MAX_MS);
  return offline ? 'offline' : 'error';
}

/** Guarda o perfil de estudo na conta, se mudou desde o último envio. */
async function sendProfile(): Promise<FlushResult | null> {
  const sync = () => useSync.getState();
  if (!useProfile.getState().onboarded || sync().profileSynced) return null;
  const sent = profileSnapshot();
  sync().setStatus('syncing');
  try {
    await authed('/api/v1/me/profile', { method: 'PUT', body: profileRequest() });
  } catch (error) {
    // Recusado pelo servidor nunca vai passar: não fica tentando para sempre.
    if (!(error instanceof ApiError && error.status === 422)) return failed(error);
  }
  // Mudou durante o envio? Fica marcado para ir de novo.
  sync().setProfileSynced(profileSnapshot() === sent);
  return null;
}

async function send(): Promise<FlushResult> {
  const sync = () => useSync.getState();
  if (!apiEnabled() || !sync().ownerId) return 'done';
  const profile = await sendProfile();
  if (profile) return profile;
  let sent = false;
  while (sync().pending.length > 0) {
    const batch = sync().pending.slice(0, BATCH);
    sync().setStatus('syncing');
    try {
      await authed('/api/v1/progress/events', { method: 'POST', body: { events: batch } });
      sync().remove(batch.map((e) => e.id));
      sent = true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 422) {
        // Evento que o servidor recusa nunca vai passar: sai da fila para não travar os outros.
        const bad = rejected(batch, error);
        sync().remove(bad.length ? bad : batch.map((e) => e.id));
        continue;
      }
      return failed(error);
    }
  }
  if (!useSync.getState().profileSynced && useProfile.getState().onboarded) {
    // O perfil mudou enquanto os eventos iam: manda de novo.
    const again = await sendProfile();
    if (again) return again;
  }
  retryMs = RETRY_MIN_MS;
  sync().setStatus('idle', sent ? new Date().toISOString() : undefined);
  return 'done';
}

/** Envia a fila agora (um envio por vez; chamadas simultâneas esperam o mesmo). */
export function flush(): Promise<FlushResult> {
  flushing ??= send().finally(() => {
    flushing = null;
  });
  return flushing;
}

/**
 * O progresso guardado neste aparelho, como eventos para o servidor. Atividades antigas
 * (de antes dos UUIDs) ganham um UUID estável; fases antigas, que não guardavam o XP-base
 * e os erros, usam o XP-base do conteúdo e o melhor resultado guardado.
 */
export function eventsFromActivities(): ServerEvent[] {
  const { activities, gameLevels } = useProgress.getState();
  const events: ServerEvent[] = [];
  for (const a of [...activities].reverse()) {
    const id = isUuid(a.id) ? a.id : uuidFrom(a.id);
    const occurred_at = isoLocal(new Date(a.at));
    switch (a.type) {
      case 'lesson_completed':
      case 'term_viewed':
      case 'profession_viewed':
        events.push({ id, type: a.type, ref_id: a.refId, occurred_at });
        break;
      case 'quick_challenge':
        events.push({ id, type: a.type, ref_id: a.refId, occurred_at, correct: !!a.correct });
        break;
      case 'game_level_completed': {
        const [gameId = '', levelId = ''] = a.refId.split(':');
        const base = a.baseXp ?? levelsOf(content(), gameId)?.find((l) => l.id === levelId)?.xp;
        if (!base) break;
        const round = gameId === 'lightning' ? content().levels.lightning.find((r) => r.id === levelId) : undefined;
        const total = a.total ?? round?.questions.length;
        events.push({
          id,
          type: a.type,
          ref_id: a.refId,
          occurred_at,
          base_xp: Math.min(base, MAX_BASE_XP),
          mistakes: a.mistakes ?? gameLevels[gameId]?.[levelId]?.mistakes ?? 0,
          ...(total !== undefined ? { total } : {}),
        });
        break;
      }
      default:
        break; // nós do roadmap são derivados das aulas e fases: o servidor não precisa deles
    }
  }
  return events;
}

type EventsPage = { events: HistoryEvent[]; next_cursor: string | null };

async function downloadHistory(): Promise<HistoryEvent[]> {
  const events: HistoryEvent[] = [];
  let cursor: string | null = null;
  do {
    const page: EventsPage = await authed<EventsPage>('/api/v1/progress/events', {
      query: cursor ? { limit: '500', cursor } : { limit: '500' },
    });
    events.push(...page.events);
    cursor = page.next_cursor;
  } while (cursor);
  return events;
}

/** Troca o progresso deste aparelho pelo histórico da conta. Falhou? Fica marcado para depois. */
export async function restore(): Promise<boolean> {
  try {
    const history = await downloadHistory();
    await holdWrites(() => {
      useProgress.getState().reset();
      replayEvents(history);
    });
    useSync.getState().setRestorePending(false);
    return true;
  } catch {
    useSync.getState().setRestorePending(true);
    return false;
  }
}

/**
 * Logo depois de entrar ou criar a conta (os tokens já estão guardados).
 * Nunca lança: a conta já está aberta, e o que falhar aqui é tentado de novo depois.
 */
export async function connect(user: ServerUser, { newAccount }: { newAccount: boolean }): Promise<void> {
  const userId = user.id;
  const { ownerId } = useSync.getState();
  if (ownerId && ownerId !== userId) {
    // Progresso de outra conta: já está no servidor dela e não se mistura com esta.
    useProgress.getState().reset();
    useSync.getState().reset();
  } else if (!ownerId) {
    // Progresso de visitante neste aparelho: passa a ser desta conta.
    useSync.getState().enqueue(eventsFromActivities());
  }
  // As escolhas do onboarding: as da conta valem aqui; sem elas, as deste aparelho vão para a conta.
  settleProfile(user, ownerId);
  useSync.getState().setOwner(userId);
  const result = await flush();
  if (newAccount) return;
  if (result === 'done') await restore();
  else useSync.getState().setRestorePending(true);
}

/** Ao sair da conta ou excluí-la: o progresso dela sai deste aparelho (continua no servidor). */
export function forgetAccountProgress() {
  if (timer) clearTimeout(timer);
  timer = null;
  useProgress.getState().reset();
  useSync.getState().reset();
}

async function resume() {
  const result = await flush();
  const { restorePending, ownerId } = useSync.getState();
  if (result === 'done' && restorePending && ownerId) await restore();
}

/**
 * Liga a sincronização (no começo do app). Sem API configurada, não faz nada.
 * Devolve a função que desliga (usada nos testes e ao desmontar).
 */
export function startSync(): () => void {
  if (!apiEnabled()) return () => undefined;

  // Conta "só deste aparelho" (protótipo) não existe no servidor: vira visitante, com o mesmo progresso.
  const session = useSession.getState().session;
  if (session?.kind === 'account' && session.local) useSession.getState().start({ kind: 'guest', since: session.since });

  const stopQueue = useSync.subscribe((s, prev) => {
    if (s.pending.length > prev.pending.length) schedule(DEBOUNCE_MS);
  });
  // Terminou o onboarding ou mudou o perfil depois: vai para a conta.
  const stopProfile = useProfile.subscribe((s) => {
    if (applyingServerProfile() || !s.onboarded || !useSync.getState().ownerId) return;
    useSync.getState().setProfileSynced(false);
    schedule(DEBOUNCE_MS);
  });
  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active') void resume();
  });
  void resume();

  return () => {
    stopQueue();
    stopProfile();
    appState.remove();
    if (timer) clearTimeout(timer);
    timer = null;
  };
}
