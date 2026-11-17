import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage, STORAGE_VERSION } from './storage';

/**
 * Quem está usando o app neste aparelho: visitante (sem conta) ou conta.
 *
 * - Conta da API (`local: false`): os tokens ficam no Expo SecureStore (services/tokens),
 *   nunca aqui. Aqui só nome, e-mail e o id da conta.
 * - Conta "só deste aparelho" (`local: true`): o modo protótipo, quando o app roda sem API.
 *
 * Nunca guarda senha.
 */
export type Session =
  | { kind: 'guest'; since: string }
  | {
      kind: 'account';
      name: string;
      email: string;
      since: string;
      /** true: conta só deste aparelho (sem servidor). false: conta da API do Kivo Lab. */
      local: boolean;
      /** Id da conta na API (só quando `local` é false). */
      userId?: string;
      /** false: conta criada com Google, sem senha (confirma ações sensíveis pelo Google). */
      password?: boolean;
    };

export type AccountSession = Extract<Session, { kind: 'account' }>;
export type RemoteAccountSession = AccountSession & { local: false; userId: string };

export const isRemoteAccount = (session: Session | null): session is RemoteAccountSession =>
  session?.kind === 'account' && !session.local;

type SessionState = {
  session: Session | null;
  /** Aviso para a tela de entrada (ex.: a sessão expirou). Não é guardado. */
  notice: string | null;
  start: (session: Session) => void;
  signOut: () => void;
  /** Encerra a sessão com um aviso para a tela de entrada. */
  end: (notice: string) => void;
  clearNotice: () => void;
};

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      session: null,
      notice: null,
      start: (session) => set({ session, notice: null }),
      signOut: () => set({ session: null }),
      end: (notice) => set({ session: null, notice }),
      clearNotice: () => set({ notice: null }),
    }),
    {
      name: 'kivo.session',
      storage: persistStorage,
      version: STORAGE_VERSION,
      partialize: (s) => ({ session: s.session }),
    },
  ),
);
