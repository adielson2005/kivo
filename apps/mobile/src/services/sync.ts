/**
 * Sincronização do progresso com a API — offline primeiro.
 *
 * - Cada ação vira um evento com UUID na fila (store/sync), enviada em lotes quando há
 *   conexão: logo depois da ação, ao abrir o app e ao voltar para ele. Sem conexão, tenta
 *   de novo com espera crescente. O servidor ignora eventos repetidos: reenviar é seguro.
 * - Ao entrar numa conta, o progresso de visitante deste aparelho passa para ela; o de outra
 *   conta é apagado daqui (já está guardado no servidor dela). Depois o histórico da conta é
 *   baixado e reproduzido com as mesmas regras (`replayEvents`), mantendo os mesmos ids.
 */
import { AppState } from 'react-native';

import { algorithmLevels } from '@/content/algorithmLevels';
import { bugHuntLevels } from '@/content/bugHuntLevels';
import { completeCodeLevels } from '@/content/completeCodeLevels';
import { lightningRounds } from '@/content/lightningRounds';
import { memoryLevels } from '@/content/memoryLevels';
import { isUuid, uuidFrom } from '@/lib/id';
import { isoLocal } from '@/lib/time';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { useSession } from '@/store/session';
import { holdWrites } from '@/store/storage';
import { type ServerEvent, useSync } from '@/store/sync';

import { ApiError, authed, OfflineError, SessionExpiredError } from './api';
import { apiEnabled } from './config';
import { type HistoryEvent, replayEvents } from './rewards';

const BATCH = 100;
const RETRY_MIN_MS = 15_000;
const RETRY_MAX_MS = 5 * 60_000;
/** Junta ações seguidas (ex.: as respostas de uma aula) num envio só. */
const DEBOUNCE_MS = 1500;
/** O servidor limita o XP-base de uma fase (sem o catálogo de fases, ele não confere o valor). */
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

async function send(): Promise<FlushResult> {
  const sync = () => useSync.getState();
  if (!apiEnabled() || !sync().ownerId) return 'done';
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
      if (error instanceof SessionExpiredError) {
        sync().setStatus('idle');
        return 'expired';
      }
      const offline = error instanceof OfflineError;
      sync().setStatus(offline ? 'offline' : 'error');
      schedule(retryMs);
      retryMs = Math.min(retryMs * 2, RETRY_MAX_MS);
      return offline ? 'offline' : 'error';
    }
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

const LEVELS: Record<string, readonly { id: string; xp: number }[]> = {
  algorithm: algorithmLevels,
  'bug-hunt': bugHuntLevels,
  'complete-code': completeCodeLevels,
  memory: memoryLevels,
  lightning: lightningRounds,
};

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
        const base = a.baseXp ?? LEVELS[gameId]?.find((l) => l.id === levelId)?.xp;
        if (!base) break;
        const round = gameId === 'lightning' ? lightningRounds.find((r) => r.id === levelId) : undefined;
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
export async function connect(userId: string, { newAccount }: { newAccount: boolean }): Promise<void> {
  const { ownerId } = useSync.getState();
  if (ownerId && ownerId !== userId) {
    // Progresso de outra conta: já está no servidor dela e não se mistura com esta.
    useProgress.getState().reset();
    useSync.getState().reset();
  } else if (!ownerId) {
    // Progresso de visitante neste aparelho: passa a ser desta conta.
    useSync.getState().enqueue(eventsFromActivities());
  }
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
  const stopProfile = useProfile.subscribe((s, prev) => {
    if (s.ageGroup !== prev.ageGroup && useSync.getState().ownerId) {
      authed('/api/v1/me', { method: 'PATCH', body: { age_group: s.ageGroup } }).catch(() => undefined);
    }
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
