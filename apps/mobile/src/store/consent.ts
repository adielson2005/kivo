import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage, STORAGE_VERSION } from './storage';

/**
 * Consentimentos (LGPD) de quem usa este aparelho: a versão dos Termos de Uso e da Política
 * de Privacidade aceita e quando, e a autorização do responsável (crianças de até 12 anos).
 * Com uma conta da API, o registro que vale é o do servidor; aqui fica a cópia.
 */
type ConsentState = {
  termsVersion: string | null;
  acceptedAt: string | null;
  guardianConsentAt: string | null;
  accept: (version: string, at?: string) => void;
  authorizeGuardian: (at?: string) => void;
  set: (patch: Partial<Pick<ConsentState, 'termsVersion' | 'acceptedAt' | 'guardianConsentAt'>>) => void;
  reset: () => void;
};

const initial = { termsVersion: null, acceptedAt: null, guardianConsentAt: null };
const now = () => new Date().toISOString();

export const useConsent = create<ConsentState>()(
  persist(
    (set) => ({
      ...initial,
      accept: (termsVersion, at = now()) => set({ termsVersion, acceptedAt: at }),
      authorizeGuardian: (at = now()) => set((s) => ({ guardianConsentAt: s.guardianConsentAt ?? at })),
      set: (patch) => set(patch),
      reset: () => set(initial),
    }),
    { name: 'kivo.consent', storage: persistStorage, version: STORAGE_VERSION },
  ),
);
