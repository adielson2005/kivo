import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { AgeGroup, Goal, Interest, Knowledge } from '@/domain/profile';

import { persistStorage, STORAGE_VERSION } from './storage';

type ProfileState = {
  onboarded: boolean;
  nickname: string;
  /** Nome de usuário (@), sem o @. Vazio: ainda não escolheu. */
  username: string;
  /** "Sobre você" (curto). Crianças não têm. */
  bio: string;
  /** Foto do perfil (data URL JPEG, já reduzida). null: sem foto. */
  avatar: string | null;
  /** Versão da foto na conta (a API muda a cada foto nova): diz quando baixar de novo. */
  avatarVersion: string | null;
  /** ID público da conta (9 números): para os amigos acharem. null: sem conta na API. */
  publicId: number | null;
  /** A conta ainda precisa informar o CPF (adolescentes e adultos, depois de criar a conta). */
  documentRequired: boolean;
  /** O CPF como aparece (•••.•••.•••-12). O CPF em si nunca fica no aparelho. */
  documentMasked: string | null;
  /** Pediu isenção do CPF ("moro fora, sem CPF") e ainda espera a equipe liberar. */
  documentWaiverPending: boolean;
  ageGroup: AgeGroup | null;
  knowledge: Knowledge | null;
  goal: Goal | null;
  interests: Interest[];
  dailyMinutes: number;
  /** Acertos no diagnóstico inicial (null = pulou). */
  diagnosisScore: number | null;
  update: (patch: Partial<ProfileData>) => void;
  toggleInterest: (interest: Interest) => void;
  completeOnboarding: () => void;
  reset: () => void;
};

type ProfileData = Omit<ProfileState, 'update' | 'toggleInterest' | 'completeOnboarding' | 'reset'>;

const initial: ProfileData = {
  onboarded: false,
  nickname: '',
  username: '',
  bio: '',
  avatar: null,
  avatarVersion: null,
  publicId: null,
  documentRequired: false,
  documentMasked: null,
  documentWaiverPending: false,
  ageGroup: null,
  knowledge: null,
  goal: null,
  interests: [],
  dailyMinutes: 10,
  diagnosisScore: null,
};

export const useProfile = create<ProfileState>()(
  persist(
    (set) => ({
      ...initial,
      update: (patch) => set(patch),
      toggleInterest: (interest) =>
        set((s) => ({
          interests: s.interests.includes(interest)
            ? s.interests.filter((i) => i !== interest)
            : [...s.interests, interest],
        })),
      completeOnboarding: () => set({ onboarded: true }),
      reset: () => set(initial),
    }),
    { name: 'kivo.profile', storage: persistStorage, version: STORAGE_VERSION },
  ),
);
