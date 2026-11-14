import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage, STORAGE_VERSION } from './storage';

export type ServerEventType =
  | 'lesson_completed'
  | 'game_level_completed'
  | 'quick_challenge'
  | 'term_viewed'
  | 'profession_viewed'
  | 'answer';

/**
 * Evento no formato da API (`POST /api/v1/progress/events`). Nunca leva XP: o servidor
 * calcula. O `id` é gerado no aparelho e torna o envio idempotente.
 */
export type ServerEvent = {
  id: string;
  type: ServerEventType;
  ref_id: string;
  /** ISO 8601 com o fuso do aparelho (o servidor usa o dia local). */
  occurred_at: string;
  correct?: boolean;
  mistakes?: number;
  base_xp?: number;
  total?: number;
};

export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'error';

/** Partes da conta guardadas inteiras no servidor (services/accountData). */
export type AccountDoc = 'profile' | 'preferences' | 'library';

/** Teto da fila: um aparelho muito tempo sem conexão não cresce sem limite (saem os mais antigos). */
const MAX_PENDING = 3000;

type SyncState = {
  /** Conta dona do progresso guardado neste aparelho (null: progresso de visitante). */
  ownerId: string | null;
  /** Eventos esperando para ir ao servidor, do mais antigo ao mais novo. */
  pending: ServerEvent[];
  status: SyncStatus;
  lastSyncAt: string | null;
  /** Baixar o histórico da conta ficou para depois (ex.: a conexão caiu logo depois de entrar). */
  restorePending: boolean;
  /** Partes da conta que mudaram aqui e ainda não estão iguais no servidor. */
  dirty: Record<AccountDoc, boolean>;
  enqueue: (events: ServerEvent[]) => void;
  remove: (ids: string[]) => void;
  setOwner: (ownerId: string | null) => void;
  setStatus: (status: SyncStatus, syncedAt?: string) => void;
  setRestorePending: (value: boolean) => void;
  markDoc: (doc: AccountDoc, dirty: boolean) => void;
  reset: () => void;
};

const initial = {
  ownerId: null,
  pending: [],
  status: 'idle' as const,
  lastSyncAt: null,
  restorePending: false,
  // Começa tudo por enviar: numa instalação antiga, o que já existia vai uma vez para a conta.
  dirty: { profile: true, preferences: true, library: true },
};

export const useSync = create<SyncState>()(
  persist(
    (set) => ({
      ...initial,
      enqueue: (events) =>
        set((s) => {
          const known = new Set(s.pending.map((e) => e.id));
          const fresh = events.filter((e) => !known.has(e.id));
          return fresh.length ? { pending: [...s.pending, ...fresh].slice(-MAX_PENDING) } : s;
        }),
      remove: (ids) =>
        set((s) => {
          const drop = new Set(ids);
          return { pending: s.pending.filter((e) => !drop.has(e.id)) };
        }),
      setOwner: (ownerId) => set({ ownerId }),
      setStatus: (status, syncedAt) => set(syncedAt ? { status, lastSyncAt: syncedAt } : { status }),
      setRestorePending: (restorePending) => set({ restorePending }),
      markDoc: (doc, dirty) => set((s) => ({ dirty: { ...s.dirty, [doc]: dirty } })),
      reset: () => set(initial),
    }),
    {
      name: 'kivo.sync',
      storage: persistStorage,
      version: STORAGE_VERSION,
      partialize: (s) => ({
        ownerId: s.ownerId,
        pending: s.pending,
        lastSyncAt: s.lastSyncAt,
        restorePending: s.restorePending,
        dirty: s.dirty,
      }),
    },
  ),
);
