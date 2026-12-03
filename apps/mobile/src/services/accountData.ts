/**
 * O que a conta guarda além do progresso: perfil de estudo (onboarding), preferências e
 * biblioteca, e os consentimentos (LGPD).
 *
 * Com a API, tudo isso fica no banco: entrar de novo, ou em outro aparelho, traz de volta.
 * Cada parte é enviada inteira (`PUT /api/v1/me/...`) quando muda, junto com a
 * sincronização do progresso (services/sync), com as mesmas regras de conexão.
 */
import type { AgeGroup, Goal, Interest, Knowledge } from '@/domain/profile';
import { useConsent } from '@/store/consent';
import { useLibrary } from '@/store/library';
import { type ReadingScale, type TermLanguage, type ThemePreference, usePreferences, type VoiceSpeed } from '@/store/preferences';
import { useProfile } from '@/store/profile';
import { type AccountDoc, useSync } from '@/store/sync';

export type ServerProfile = {
  nickname: string;
  knowledge: Knowledge | null;
  goal: Goal | null;
  interests: Interest[];
  daily_minutes: number;
  diagnosis_score: number | null;
};

export type ServerPreferences = {
  theme: ThemePreference;
  reduce_motion: boolean;
  haptics: boolean;
  /** Servidor de antes desta opção não manda: vale ligado. */
  sounds?: boolean;
  notifications: boolean;
  competition: boolean;
  term_language: TermLanguage;
  reading_scale: ReadingScale;
  easy_reading: boolean;
  voice_speed: VoiceSpeed;
};

export type ServerLibrary = {
  saved_professions: string[];
  favorite_lessons: string[];
  favorite_terms: string[];
  term_history: string[];
};

/** A conta como a API devolve (`UserOut`), só com o que o app usa. */
export type ServerUser = {
  id: string;
  name: string;
  email: string;
  age_group: AgeGroup | null;
  profile?: ServerProfile | null;
  onboarded?: boolean;
  preferences?: ServerPreferences | null;
  library?: ServerLibrary | null;
  terms_version?: string | null;
  terms_accepted_at?: string | null;
  guardian_consent_at?: string | null;
  /** Perfil: nome de usuário (@), "sobre você" e a versão da foto (null: sem foto). */
  username?: string | null;
  bio?: string | null;
  avatar_version?: string | null;
  /** Como a conta entra (false em conta criada com Google, que não tem senha). */
  has_password?: boolean;
  google_linked?: boolean;
  /** ID público (amigos) e o CPF: falta informar? como aparece (•••.•••.•••-12). */
  public_id?: number;
  document_required?: boolean;
  document_masked?: string | null;
  /** País da conta (ISO-3166-1 alfa-2; null: não se sabe), isenção do CPF (de fora) e se há
   *  pedido de isenção à espera da equipe. */
  country?: string | null;
  document_exempt?: boolean;
  document_waiver_pending?: boolean;
};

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

export function preferencesForServer(): ServerPreferences {
  const p = usePreferences.getState();
  return {
    theme: p.theme,
    reduce_motion: p.reduceMotion,
    haptics: p.haptics,
    sounds: p.sounds,
    notifications: p.notifications,
    competition: p.competition,
    term_language: p.termLanguage,
    reading_scale: p.readingScale,
    easy_reading: p.easyReading,
    voice_speed: p.voiceSpeed,
  };
}

export function libraryForServer(): ServerLibrary {
  const l = useLibrary.getState();
  return {
    saved_professions: l.savedProfessions,
    favorite_lessons: l.favoriteLessons,
    favorite_terms: l.favoriteTerms,
    term_history: l.termHistory,
  };
}

/** Cada parte: para onde vai, o que vai e se já pode ir. */
export const ACCOUNT_DOCS: Record<AccountDoc, { path: string; body: () => object; ready: () => boolean }> = {
  profile: {
    path: '/api/v1/me/profile',
    body: () => ({
      ...profileForServer(),
      age_group: useProfile.getState().ageGroup,
      guardian_consent: useConsent.getState().guardianConsentAt !== null,
    }),
    // O perfil só vai depois de terminar o onboarding.
    ready: () => useProfile.getState().onboarded,
  },
  preferences: { path: '/api/v1/me/preferences', body: preferencesForServer, ready: () => true },
  library: { path: '/api/v1/me/library', body: libraryForServer, ready: () => true },
};

export const docSnapshot = (doc: AccountDoc) => JSON.stringify(ACCOUNT_DOCS[doc].body());

let applying = false;
/** true enquanto os dados da conta estão sendo aplicados aqui (não é uma mudança para enviar). */
export const applyingAccountData = () => applying;

function applyFromServer(user: ServerUser, docs: { profile: boolean; preferences: boolean; library: boolean }) {
  applying = true;
  try {
    const p = user.profile;
    if (docs.profile && p) {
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
    }
    const prefs = user.preferences;
    if (docs.preferences && prefs) {
      usePreferences.getState().set({
        reduceMotion: prefs.reduce_motion,
        haptics: prefs.haptics,
        sounds: prefs.sounds ?? true,
        notifications: prefs.notifications,
        competition: prefs.competition,
        termLanguage: prefs.term_language,
        readingScale: prefs.reading_scale,
        easyReading: prefs.easy_reading,
        voiceSpeed: prefs.voice_speed,
      });
      usePreferences.getState().setTheme(prefs.theme);
    }
    // Crianças: competição pública desligada (a mesma regra do onboarding).
    if (user.age_group === 'kids') usePreferences.getState().set({ competition: false });
    const lib = user.library;
    if (docs.library && lib) {
      useLibrary.setState({
        savedProfessions: lib.saved_professions,
        favoriteLessons: lib.favorite_lessons,
        favoriteTerms: lib.favorite_terms,
        termHistory: lib.term_history,
      });
    }
  } finally {
    applying = false;
  }
}

/**
 * Ao entrar numa conta (antes de sincronizar). `previousOwner` é a conta dona dos dados
 * deste aparelho até agora (null: visitante ou conta só deste aparelho).
 *
 * Para cada parte: se a conta já tem, vale a da conta. Se não tem, a deste aparelho vai
 * para a conta — a não ser que seja de outra conta: aí recomeça do zero (perfil e
 * biblioteca são pessoais; as preferências do aparelho ficam).
 */
export function settleAccount(user: ServerUser, previousOwner: string | null) {
  const mine = previousOwner === null || previousOwner === user.id;
  const fromServer = {
    profile: !!(user.onboarded && user.profile),
    preferences: !!user.preferences,
    library: !!user.library,
  };
  if (!fromServer.profile && !(mine && useProfile.getState().onboarded)) useProfile.getState().reset();
  if (!fromServer.library && !mine) useLibrary.getState().reset();
  applyFromServer(user, fromServer);

  useConsent.getState().set({
    termsVersion: user.terms_version ?? null,
    acceptedAt: user.terms_accepted_at ?? null,
    guardianConsentAt: user.guardian_consent_at ?? null,
  });

  const sync = useSync.getState();
  for (const doc of Object.keys(fromServer) as AccountDoc[]) sync.markDoc(doc, !fromServer[doc]);
}

/** Partes da conta que mudaram aqui e ainda não foram salvas (e já podem ir). */
export const unsavedDocs = (): AccountDoc[] =>
  (Object.keys(ACCOUNT_DOCS) as AccountDoc[]).filter((doc) => useSync.getState().dirty[doc] && ACCOUNT_DOCS[doc].ready());
