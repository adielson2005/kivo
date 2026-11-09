import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage, STORAGE_VERSION } from './storage';

/**
 * Sessão do protótipo. Guarda só quem está usando o app neste aparelho:
 * visitante (sem conta) ou conta (nome + e-mail). Nunca guarda senha.
 * Na Fase 5, a conta passa a ter tokens do servidor no Expo SecureStore.
 */
export type Session =
  | { kind: 'guest'; since: string }
  | { kind: 'account'; name: string; email: string; since: string; /** Conta só local (ainda sem servidor). */ local: true };

type SessionState = {
  session: Session | null;
  start: (session: Session) => void;
  signOut: () => void;
};

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      session: null,
      start: (session) => set({ session }),
      signOut: () => set({ session: null }),
    }),
    { name: 'kivo.session', storage: persistStorage, version: STORAGE_VERSION },
  ),
);
