import { Share } from 'react-native';

import { isUuid, uuid, uuidFrom } from '@/lib/id';
import { isoLocal } from '@/lib/time';
import { TERMS_VERSION } from '@/content/legal';
import { useConsent } from '@/store/consent';
import { useLibrary } from '@/store/library';
import { usePreferences } from '@/store/preferences';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { useSession } from '@/store/session';
import { useSync } from '@/store/sync';
import { useToasts } from '@/store/toasts';
import { createFakeApi, type FakeApi } from '@/testing/fakeApi';

import { authed, SessionExpiredError } from '../api';
import { auth } from '../auth';
import { type ServerProfile, unsavedDocs } from '../accountData';
import { exportMyData } from '../privacy';
import { setApiUrl } from '../config';
import { rewards } from '../rewards';
import { flush, forgetAccountProgress, startSync } from '../sync';
import { tokens } from '../tokens';

const now = new Date(2026, 10, 6, 10);
const ANA = { name: 'Ana', email: 'ana@exemplo.com', password: 'segredo123' };
const realFetch = globalThis.fetch;
let api: FakeApi;

/** Cria a conta da Ana e começa a sessão, como a tela de entrada faz. */
async function signUpAna() {
  const result = await auth.signUp({ ...ANA, acceptTerms: true });
  if (!result.ok) throw new Error(result.message);
  useSession.getState().start(result.session);
  return result.session;
}

beforeEach(async () => {
  api = createFakeApi();
  globalThis.fetch = api.handle;
  setApiUrl('http://api.test');
  forgetAccountProgress();
  useLibrary.getState().reset();
  useConsent.getState().reset();
  usePreferences.setState({ theme: 'system', competition: true, termLanguage: 'en', readingScale: 1, easyReading: false, voiceSpeed: 1 });
  useProfile.getState().reset();
  useSession.setState({ session: null, notice: null });
  useToasts.setState({ queue: [] });
  await tokens.clear();
});

afterEach(() => forgetAccountProgress());

afterAll(() => {
  globalThis.fetch = realFetch;
  setApiUrl(null);
});

describe('sincronização do progresso', () => {
  it('sem conta da API, nada vai para a fila', () => {
    rewards.lessonCompleted('algoritmos', now);
    expect(useSync.getState().pending).toHaveLength(0);
  });

  it('criar conta leva o progresso de visitante, inclusive ids antigos', async () => {
    rewards.lessonCompleted('algoritmos', new Date(2026, 10, 5, 10));
    // Atividade gravada por uma versão antiga do app (id fora do formato UUID).
    useProgress.setState((s) => ({
      activities: s.activities.map((a) => (a.type === 'lesson_completed' ? { ...a, id: 'mf1x-abc123' } : a)),
    }));

    await signUpAna();
    expect(api.events.map((e) => [e.type, e.id])).toEqual([['lesson_completed', uuidFrom('mf1x-abc123')]]);
    expect(useSync.getState().pending).toHaveLength(0);
  });

  it('com a conta, cada ação vira um evento com UUID e o fuso do aparelho', async () => {
    await signUpAna();
    rewards.quickChallenge('q-ordem', 'sequencia', true, now);
    rewards.gameLevelCompleted('lightning', 'logica', { base: 20, mistakes: 2, total: 5 }, now);

    const [quick, round] = useSync.getState().pending;
    expect(quick).toMatchObject({ type: 'quick_challenge', ref_id: 'q-ordem', correct: true, occurred_at: isoLocal(now) });
    expect(isUuid(quick.id)).toBe(true);
    expect(round).toMatchObject({ ref_id: 'lightning:logica', base_xp: 20, mistakes: 2, total: 5 });
    expect(round).not.toHaveProperty('xp'); // o XP é do servidor

    expect(await flush()).toBe('done');
    expect(api.events).toHaveLength(2);
    expect(useSync.getState()).toMatchObject({ pending: [], status: 'idle' });
  });

  it('sem conexão, a fila espera; com conexão, envia', async () => {
    await signUpAna();
    api.setOnline(false);
    rewards.termViewed('api', now);
    expect(await flush()).toBe('offline');
    expect(useSync.getState()).toMatchObject({ status: 'offline' });
    expect(useSync.getState().pending).toHaveLength(1);

    api.setOnline(true);
    expect(await flush()).toBe('done');
    expect(useSync.getState().pending).toHaveLength(0);
    expect(api.events.map((e) => e.ref_id)).toEqual(['api']);
  });

  it('evento recusado pelo servidor sai da fila sem travar os outros', async () => {
    await signUpAna();
    const at = isoLocal(now);
    useSync.getState().enqueue([
      { id: uuid(), type: 'lesson_completed', ref_id: 'invalido', occurred_at: at },
      { id: uuid(), type: 'term_viewed', ref_id: 'api', occurred_at: at },
    ]);
    expect(await flush()).toBe('done');
    expect(useSync.getState().pending).toHaveLength(0);
    expect(api.events.map((e) => e.ref_id)).toEqual(['api']);
  });

  it('ao entrar, o histórico da conta é restaurado — mesmos ids, sem avisos', async () => {
    const ids = [uuid(), uuid(), uuid(), uuid()];
    api.seed({ id: 'u-ana', ...ANA }, [
      { id: ids[0], type: 'lesson_completed', ref_id: 'algoritmos', occurred_at: '2026-11-05T10:00:00.000-03:00' },
      { id: ids[1], type: 'game_level_completed', ref_id: 'algorithm:cafe', occurred_at: '2026-11-05T10:05:00.000-03:00', base_xp: 25, mistakes: 1 },
      { id: ids[2], type: 'quick_challenge', ref_id: 'q-ordem', occurred_at: '2026-11-05T10:06:00.000-03:00', correct: true },
      { id: ids[3], type: 'answer', ref_id: 'condicional', occurred_at: '2026-11-05T10:07:00.000-03:00', correct: false },
    ]);

    const result = await auth.signIn({ email: ANA.email, password: ANA.password });
    expect(result).toMatchObject({ ok: true, session: { kind: 'account', local: false, userId: 'u-ana' } });

    const p = useProgress.getState();
    expect(p.completedLessons.algoritmos).toBeDefined();
    expect(p.gameLevels.algorithm.cafe.xp).toBe(20);
    expect(p.concepts.sequencia).toMatchObject({ correct: 1 });
    expect(p.concepts.condicional).toMatchObject({ wrong: 1 });
    expect(p.activities.map((a) => a.id)).toEqual(expect.arrayContaining(ids.slice(0, 3)));
    expect(p.xp).toBeGreaterThanOrEqual(30 + 20 + 5);
    expect(useToasts.getState().queue).toHaveLength(0); // restaurar não comemora de novo
    expect(useSync.getState().pending).toHaveLength(0); // nem reenvia
  });

  it('o progresso de outra conta não se mistura com o desta', async () => {
    // A Bia usou este aparelho; a sessão dela expirou com progresso guardado aqui.
    useSync.getState().setOwner('u-bia');
    rewards.lessonCompleted('variaveis', now);
    api.seed({ id: 'u-ana', ...ANA });

    await auth.signIn({ email: ANA.email, password: ANA.password });
    expect(useProgress.getState().completedLessons.variaveis).toBeUndefined();
    expect(api.events).toHaveLength(0);
    expect(useSync.getState().ownerId).toBe('u-ana');
  });
});

describe('sessão com a API', () => {
  it('erros do servidor viram mensagens da tela', async () => {
    expect(await auth.signIn({ email: 'ninguem@exemplo.com', password: 'segredo123' })).toEqual({
      ok: false,
      errors: {},
      message: 'E-mail ou senha incorretos.',
    });
    await signUpAna();
    expect(await auth.signUp({ name: 'Outra', email: ANA.email, password: 'outra1234', acceptTerms: true })).toMatchObject({
      ok: false,
      errors: { email: 'Este e-mail já tem conta. Que tal entrar?' },
    });
    api.setOnline(false);
    expect(await auth.signIn({ email: ANA.email, password: ANA.password })).toMatchObject({
      ok: false,
      message: expect.stringMatching(/^Sem conexão/),
    });
  });

  it('a senha nunca fica guardada no aparelho', async () => {
    const session = await signUpAna();
    expect(JSON.stringify(session)).not.toContain(ANA.password);
    expect(JSON.stringify(useSync.getState())).not.toContain(ANA.password);
    expect(await tokens.refreshToken()).toMatch(/^refresh-/);
  });

  it('token de acesso vencido é renovado uma vez só, mesmo com chamadas simultâneas', async () => {
    await signUpAna();
    tokens.forgetAccess();
    const renewals = () => api.calls.filter((c) => c.path === '/api/v1/auth/refresh').length;
    await Promise.all([
      authed('/api/v1/progress/events', { query: { limit: '1' } }),
      authed('/api/v1/progress/events', { query: { limit: '1' } }),
    ]);
    expect(renewals()).toBe(1);
  });

  it('renovação recusada encerra a sessão com aviso, sem apagar o progresso', async () => {
    await signUpAna();
    rewards.lessonCompleted('algoritmos', now);
    api.revokeSessions();
    tokens.forgetAccess();

    await expect(authed('/api/v1/progress/events')).rejects.toBeInstanceOf(SessionExpiredError);
    expect(useSession.getState()).toMatchObject({ session: null, notice: 'Sua sessão terminou. Entre de novo.' });
    expect(useProgress.getState().completedLessons.algoritmos).toBeDefined();
  });

  it('sair salva o que falta; sem conexão, avisa antes de perder', async () => {
    await signUpAna();
    api.setOnline(false);
    rewards.termViewed('api', now);

    expect(await auth.signOut()).toEqual({ ok: false, pending: 1 });
    expect(useSession.getState().session).not.toBeNull();

    expect(await auth.signOut({ force: true })).toEqual({ ok: true });
    expect(useSession.getState().session).toBeNull();
    expect(useProgress.getState().activities).toHaveLength(0);
    expect(await tokens.refreshToken()).toBeNull();
  });

  it('excluir a conta pede a senha e apaga tudo, no servidor e aqui', async () => {
    await signUpAna();
    rewards.lessonCompleted('algoritmos', now);
    await flush();

    expect(await auth.deleteAccount({ password: 'errada123' })).toEqual({ ok: false, message: 'Senha incorreta.', wrongPassword: true });
    expect(await auth.deleteAccount({ password: ANA.password })).toEqual({ ok: true });
    expect(api.accounts.size).toBe(0);
    expect(api.events).toHaveLength(0);
    expect(useSession.getState()).toMatchObject({ session: null, notice: expect.stringContaining('excluída') });
    expect(useProgress.getState().xp).toBe(0);
    expect(await tokens.refreshToken()).toBeNull();
  });
});

/** Responde o onboarding como as telas fazem. */
function doOnboarding() {
  const profile = useProfile.getState();
  profile.update({ ageGroup: 'teens', nickname: 'Aninha', knowledge: 'basic', goal: 'build', dailyMinutes: 15, diagnosisScore: 3 });
  profile.toggleInterest('web');
  profile.toggleInterest('games');
  profile.completeOnboarding();
}

const ANA_PROFILE: ServerProfile = {
  nickname: 'Aninha',
  knowledge: 'basic',
  goal: 'build',
  interests: ['web', 'games'],
  daily_minutes: 15,
  diagnosis_score: 3,
};

describe('escolhas do onboarding guardadas na conta', () => {
  it('terminar o onboarding guarda as escolhas no servidor', async () => {
    await signUpAna();
    expect(useProfile.getState().onboarded).toBe(false);
    const stop = startSync();
    try {
      doOnboarding();
      expect(useSync.getState().dirty.profile).toBe(true);
      expect(await flush()).toBe('done');
    } finally {
      stop();
    }
    const account = api.accounts.get(ANA.email)!;
    expect(account.profile).toEqual(ANA_PROFILE);
    expect(account.ageGroup).toBe('teens');
    expect(useSync.getState().dirty.profile).toBe(false);
  });

  it('entrar de novo traz as escolhas e pula o onboarding', async () => {
    api.seed({ id: 'u-ana', ...ANA, ageGroup: 'kids', profile: { ...ANA_PROFILE } });
    usePreferences.getState().set({ competition: true });

    const result = await auth.signIn({ email: ANA.email, password: ANA.password });
    expect(result.ok).toBe(true);
    expect(useProfile.getState()).toMatchObject({
      onboarded: true,
      nickname: 'Aninha',
      ageGroup: 'kids',
      knowledge: 'basic',
      goal: 'build',
      interests: ['web', 'games'],
      dailyMinutes: 15,
      diagnosisScore: 3,
    });
    // Crianças: competição pública desligada, como no onboarding.
    expect(usePreferences.getState().competition).toBe(false);
    // Nada foi reenviado: o que veio da conta já está lá.
    expect(api.calls.some((c) => c.path === '/api/v1/me/profile')).toBe(false);
  });

  it('sair e entrar de novo não pede o onboarding outra vez', async () => {
    await signUpAna();
    doOnboarding();
    await flush();
    expect(await auth.signOut()).toEqual({ ok: true });
    expect(useProfile.getState().onboarded).toBe(false); // saiu deste aparelho…

    await auth.signIn({ email: ANA.email, password: ANA.password });
    expect(useProfile.getState()).toMatchObject({ onboarded: true, nickname: 'Aninha', ageGroup: 'teens' }); // …e voltou
  });

  it('onboarding feito como visitante vai junto ao criar a conta', async () => {
    doOnboarding();
    await signUpAna();
    expect(api.accounts.get(ANA.email)!.profile).toEqual(ANA_PROFILE);
    expect(useProfile.getState().onboarded).toBe(true);
  });

  it('conta antiga, sem escolhas no servidor, recebe as deste aparelho', async () => {
    api.seed({ id: 'u-ana', ...ANA });
    doOnboarding();
    await auth.signIn({ email: ANA.email, password: ANA.password });
    expect(api.accounts.get(ANA.email)!.profile).toEqual(ANA_PROFILE);
    expect(useProfile.getState().onboarded).toBe(true);
  });

  it('as escolhas de outra conta não passam para esta', async () => {
    api.seed({ id: 'u-bia', name: 'Bia', email: 'bia@exemplo.com', password: ANA.password });
    await signUpAna();
    doOnboarding();
    await flush();
    // A sessão da Ana termina sem sair (ex.: expirou) e a Bia entra neste aparelho.
    useSession.getState().end('Sua sessão terminou. Entre de novo.');

    await auth.signIn({ email: 'bia@exemplo.com', password: ANA.password });
    expect(useProfile.getState()).toMatchObject({ onboarded: false, nickname: '' });
    expect(api.accounts.get('bia@exemplo.com')!.profile).toBeNull();
  });

  it('mudou o perfil sem conexão: vai quando a conexão volta, e sair avisa', async () => {
    await signUpAna();
    doOnboarding();
    await flush();
    api.setOnline(false);
    const stop = startSync();
    try {
      useProfile.getState().update({ dailyMinutes: 30 });
      expect(await flush()).toBe('offline');
      expect(await auth.signOut()).toEqual({ ok: false, pending: 1 });

      api.setOnline(true);
      expect(await flush()).toBe('done');
    } finally {
      stop();
    }
    expect(api.accounts.get(ANA.email)!.profile?.daily_minutes).toBe(30);
    expect(useSync.getState().dirty.profile).toBe(false);
  });
});

describe('tudo da conta guardado no banco (preferências, biblioteca, consentimento)', () => {
  it('criar a conta leva o aceite, os ajustes e os favoritos de quem já usava como visitante', async () => {
    usePreferences.getState().set({ easyReading: true, voiceSpeed: 0.85 });
    useLibrary.getState().toggle('term', 'api');
    await signUpAna();
    const account = api.accounts.get(ANA.email)!;
    expect(account.termsVersion).toBe(TERMS_VERSION);
    expect(account.preferences).toMatchObject({ easy_reading: true, voice_speed: 0.85 });
    expect(account.library?.favorite_terms).toEqual(['api']);
    expect(useConsent.getState()).toMatchObject({ termsVersion: TERMS_VERSION, acceptedAt: expect.any(String) });
  });

  it('sem marcar a caixinha, o servidor também recusa', async () => {
    const result = await auth.signUp({ ...ANA, acceptTerms: false });
    expect(result).toMatchObject({ ok: false, errors: { terms: expect.stringContaining('Termos de Uso') } });
    expect(api.accounts.size).toBe(0);
  });

  it('entrar em outro aparelho traz ajustes e favoritos da conta', async () => {
    api.seed({
      id: 'u-ana',
      ...ANA,
      preferences: {
        theme: 'dark',
        reduce_motion: false,
        haptics: true,
        sounds: false,
        notifications: false,
        competition: true,
        term_language: 'es',
        reading_scale: 1.15,
        easy_reading: false,
        voice_speed: 1.15,
      },
      library: { saved_professions: [], favorite_lessons: ['algoritmos'], favorite_terms: ['api'], term_history: ['api'] },
    });
    await auth.signIn({ email: ANA.email, password: ANA.password });
    expect(usePreferences.getState()).toMatchObject({ theme: 'dark', termLanguage: 'es', readingScale: 1.15, voiceSpeed: 1.15, sounds: false });
    expect(useLibrary.getState()).toMatchObject({ favoriteLessons: ['algoritmos'], favoriteTerms: ['api'], termHistory: ['api'] });
    // Veio da conta: nada para reenviar.
    expect(api.calls.some((c) => c.path === '/api/v1/me/preferences' || c.path === '/api/v1/me/library')).toBe(false);
  });

  it('mudar um ajuste ou salvar um favorito vai para a conta', async () => {
    await signUpAna();
    await flush();
    const stop = startSync();
    try {
      usePreferences.getState().set({ readingScale: 1.3 });
      useLibrary.getState().toggle('lesson', 'algoritmos');
      expect(unsavedDocs()).toEqual(['preferences', 'library']);
      expect(await flush()).toBe('done');
    } finally {
      stop();
    }
    const account = api.accounts.get(ANA.email)!;
    expect(account.preferences?.reading_scale).toBe(1.3);
    expect(account.library?.favorite_lessons).toEqual(['algoritmos']);
    expect(unsavedDocs()).toEqual([]);
  });

  it('sair tira daqui o que é pessoal (favoritos, consentimento); os ajustes do aparelho ficam', async () => {
    await signUpAna();
    const stop = startSync(); // como no app: mudanças marcadas para ir à conta
    try {
      useLibrary.getState().toggle('term', 'api');
      usePreferences.getState().set({ easyReading: true });
      await flush();
    } finally {
      stop();
    }
    expect(await auth.signOut()).toEqual({ ok: true });
    expect(useLibrary.getState().favoriteTerms).toEqual([]);
    expect(useConsent.getState().termsVersion).toBeNull();
    expect(usePreferences.getState().easyReading).toBe(true);

    await auth.signIn({ email: ANA.email, password: ANA.password });
    expect(useLibrary.getState().favoriteTerms).toEqual(['api']); // voltou da conta
  });

  it('criança: o perfil só vai para a conta com a autorização do responsável', async () => {
    await signUpAna();
    useConsent.getState().authorizeGuardian();
    doOnboarding();
    useProfile.getState().update({ ageGroup: 'kids' });
    expect(await flush()).toBe('done');
    const account = api.accounts.get(ANA.email)!;
    expect(account.ageGroup).toBe('kids');
    expect(account.guardianConsentAt).not.toBeNull();
  });

  it('baixar meus dados: o arquivo vem do servidor', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    try {
      await signUpAna();
      rewards.termViewed('api', now);
      await flush();
      expect(await exportMyData()).toEqual({ ok: true });
      const message = String(share.mock.calls[0][0] && (share.mock.calls[0][0] as { message: string }).message);
      expect(JSON.parse(message)).toMatchObject({ conta: { email: ANA.email }, progresso: [{ tipo: 'term_viewed', item: 'api' }] });
    } finally {
      share.mockRestore();
    }
  });
});
