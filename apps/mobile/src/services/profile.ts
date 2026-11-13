/**
 * Perfil de estudo na conta — as escolhas do onboarding (apelido, faixa etária, nível,
 * objetivo, interesses, meta diária e diagnóstico).
 *
 * Com a API, elas ficam guardadas na conta (`PUT /api/v1/me/profile`): entrar de novo, ou
 * em outro aparelho, traz tudo de volta e pula o onboarding. O envio acontece junto com a
 * sincronização do progresso (services/sync), com as mesmas regras de conexão.
 */
import type { AgeGroup, Goal, Interest, Knowledge } from '@/domain/profile';
import { usePreferences } from '@/store/preferences';
import { useProfile } from '@/store/profile';
import { useSync } from '@/store/sync';

export type ServerProfile = {
  nickname: string;
  knowledge: Knowledge | null;
  goal: Goal | null;
  interests: Interest[];
  daily_minutes: number;
  diagnosis_score: number | null;
};

/** A conta como a API devolve (`UserOut`), só com o que o app usa. */
export type ServerUser = {
  id: string;
  name: string;
  email: string;
  age_group: AgeGroup | null;
  profile?: ServerProfile | null;
  onboarded?: boolean;
};

/** O perfil deste aparelho no formato da API. */
export function profileForServer(): ServerProfile {
  const p = useProfile.getState();
  return {
    nickname: p.nickname.trim(),
    knowledge: p.knowledge,
    goal: p.goal,
    interests: p.interests,
    daily_minutes: p.dailyMinutes,
    diagnosis_score: p.diagnosisScore,
  };
}

/** O que vai no `PUT /api/v1/me/profile` (o perfil e a faixa etária). */
export const profileRequest = () => ({ ...profileForServer(), age_group: useProfile.getState().ageGroup });

/** Para comparar versões do perfil (mudou desde o último envio?). */
export const profileSnapshot = () => JSON.stringify(profileRequest());

let applying = false;
/** true enquanto o perfil da conta está sendo aplicado aqui (não é uma mudança para enviar). */
export const applyingServerProfile = () => applying;

function apply(user: ServerUser & { profile: ServerProfile }) {
  const p = user.profile;
  applying = true;
  try {
    useProfile.getState().update({
      onboarded: true,
      nickname: p.nickname,
      ageGroup: user.age_group,
      knowledge: p.knowledge,
      goal: p.goal,
      interests: p.interests,
      dailyMinutes: p.daily_minutes,
      diagnosisScore: p.diagnosis_score,
    });
    // Crianças: competição pública desligada (a mesma regra do onboarding).
    if (user.age_group === 'kids') usePreferences.getState().set({ competition: false });
  } finally {
    applying = false;
  }
}

/**
 * Ao entrar numa conta (antes de sincronizar). `previousOwner` é a conta dona dos dados
 * deste aparelho até agora (null: visitante).
 *
 * - A conta já fez o onboarding: as escolhas dela valem aqui, e o onboarding não aparece.
 * - Ainda não fez, mas este aparelho fez (como visitante ou nesta mesma conta): o perfil
 *   daqui vai para a conta.
 * - Nenhum dos dois, ou o perfil daqui é de outra conta: o onboarding começa do zero.
 */
export function settleProfile(user: ServerUser, previousOwner: string | null) {
  if (user.onboarded && user.profile) {
    apply({ ...user, profile: user.profile });
    useSync.getState().setProfileSynced(true);
    return;
  }
  const mine = previousOwner === null || previousOwner === user.id;
  if (!(mine && useProfile.getState().onboarded)) useProfile.getState().reset();
  useSync.getState().setProfileSynced(false);
}
