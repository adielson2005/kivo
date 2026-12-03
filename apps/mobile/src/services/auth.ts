/**
 * Contas.
 *
 * - **Com a API** (`EXPO_PUBLIC_API_URL` definido): entrar, criar conta, sair e excluir a
 *   conta falam com o servidor. A senha vai só para a API (HTTPS em produção) e nunca é
 *   guardada no aparelho; os tokens ficam no SecureStore (services/tokens). Ao entrar, o
 *   progresso é sincronizado (services/sync), e as escolhas do onboarding ficam na conta
 *   (services/profile): entrar de novo não pede tudo outra vez.
 * - **Sem a API** (protótipo, APK de prévia): "entrar" e "criar conta" validam os campos e
 *   criam uma sessão só neste aparelho; a senha é descartada e nada sai do aparelho.
 *
 * - **Entrar com Google** (só com a API): o app manda o token de identidade do Google e a API
 *   confere com o Google. Na primeira vez, a conta ainda precisa do aceite dos Termos: a API
 *   responde `signup_required` e a tela pede o nome e a caixinha antes de criar.
 *
 * A tela trata os dois do mesmo jeito: erros por campo (`errors`) ou uma mensagem geral (`message`).
 */
import { TERMS_VERSION } from '@/content/legal';
import { type FieldErrors, nameFromEmail, normalizeEmail, validateAuth } from '@/domain/auth';
import { geoHints } from '@/lib/geoHints';
import { useConsent } from '@/store/consent';
import { useLibrary } from '@/store/library';
import { useVideos } from '@/store/videos';
import { useProfile } from '@/store/profile';
import { isRemoteAccount, type Session, useSession } from '@/store/session';
import { useSync } from '@/store/sync';

import { ApiError, authed, messageOf, request } from './api';
import { apiEnabled } from './config';
import { libraryForServer, preferencesForServer, profileForServer, type ServerUser, unsavedDocs } from './accountData';
import { connect, flush, forgetAccountProgress } from './sync';
import { refreshBody, type TokenPair, tokens } from './tokens';

/**
 * `captcha`: a API pediu para confirmar que não é um robô (quem parece suspeito: senhas erradas
 * seguidas, muitos cadastros do mesmo lugar). Vem a chave pública do widget (Cloudflare
 * Turnstile); a tela mostra o captcha e manda de novo com o token.
 */
export type AuthResult =
  | { ok: true; session: Session }
  | { ok: false; errors: FieldErrors; message?: string; captcha?: string };

const CAPTCHA_CODES = new Set(['captcha_required', 'captcha_invalid']);

/** Primeira vez com Google: falta criar a conta (o e-mail e o nome vêm do Google). */
export type GoogleSignup = { email: string; name: string };
export type GoogleResult = AuthResult | { ok: false; errors: FieldErrors; message?: string; signup: GoogleSignup };

type AuthOut = { user: ServerUser; tokens: TokenPair };

/** Simula o tempo de resposta de uma rede no modo protótipo, para a interface mostrar o "conferindo". */
const LATENCY_MS = 700;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const now = () => new Date().toISOString();

const FIELDS: (keyof FieldErrors)[] = ['name', 'email', 'password', 'terms'];

function failure(error: unknown): AuthResult {
  if (error instanceof ApiError && error.status === 403 && CAPTCHA_CODES.has(String(error.detail.code))) {
    const siteKey = typeof error.detail.site_key === 'string' ? error.detail.site_key : '';
    return { ok: false, errors: {}, message: error.message, captcha: siteKey };
  }
  if (error instanceof ApiError) {
    const errors: FieldErrors = {};
    for (const f of FIELDS) if (error.fields[f]) errors[f] = error.fields[f];
    return { ok: false, errors, message: Object.keys(errors).length ? undefined : error.message };
  }
  return { ok: false, errors: {}, message: messageOf(error) };
}

const remoteSession = (user: ServerUser): Session => ({
  kind: 'account',
  name: user.name,
  email: user.email,
  since: now(),
  local: false,
  userId: user.id,
  password: user.has_password ?? true,
});

async function open(path: string, body: object, newAccount: boolean): Promise<AuthResult> {
  try {
    const out = await request<AuthOut>(path, { method: 'POST', body });
    await tokens.save(out.tokens);
    await connect(out.user, { newAccount });
    return { ok: true, session: remoteSession(out.user) };
  } catch (error) {
    return failure(error);
  }
}

export const auth = {
  /** `captchaToken`: a resposta do captcha, quando a API pediu (ver AuthResult). */
  async signIn(input: { email: string; password: string; captchaToken?: string }): Promise<AuthResult> {
    const errors = validateAuth('signin', input);
    if (Object.keys(errors).length) return { ok: false, errors };
    const email = normalizeEmail(input.email);
    if (apiEnabled()) {
      return open('/api/v1/auth/login', { email, password: input.password, captcha_token: input.captchaToken }, false);
    }

    await wait(LATENCY_MS);
    return { ok: true, session: { kind: 'account', name: nameFromEmail(email), email, since: now(), local: true } };
  },

  /** `acceptTerms`: a caixinha dos Termos de Uso e da Política de Privacidade (obrigatória). */
  async signUp(input: {
    name: string;
    email: string;
    password: string;
    acceptTerms: boolean;
    captchaToken?: string;
  }): Promise<AuthResult> {
    const errors = validateAuth('signup', input);
    if (Object.keys(errors).length) return { ok: false, errors };
    const name = input.name.trim();
    const email = normalizeEmail(input.email);
    const guardianConsent = useConsent.getState().guardianConsentAt !== null;
    if (apiEnabled()) {
      const { ageGroup, onboarded } = useProfile.getState();
      const { timezone, locale } = geoHints();
      // Usou o app como visitante antes de criar a conta: escolhas, ajustes e favoritos já vão junto.
      return open(
        '/api/v1/auth/signup',
        {
          name,
          email,
          password: input.password,
          age_group: ageGroup,
          profile: onboarded ? profileForServer() : undefined,
          preferences: preferencesForServer(),
          library: libraryForServer(),
          accept_terms: true,
          terms_version: TERMS_VERSION,
          guardian_consent: guardianConsent,
          captcha_token: input.captchaToken,
          timezone,
          locale,
        },
        true,
      );
    }

    await wait(LATENCY_MS);
    // Conta só deste aparelho: o aceite fica registrado aqui.
    useConsent.getState().accept(TERMS_VERSION);
    return { ok: true, session: { kind: 'account', name, email, since: now(), local: true } };
  },

  /**
   * Entrar com Google. `signup`: na primeira vez, o nome e o aceite dos Termos (a caixinha);
   * vão junto as escolhas e ajustes de quem usou o app como visitante, como no cadastro.
   */
  async signInWithGoogle(idToken: string, signup?: { name: string; acceptTerms: boolean }): Promise<GoogleResult> {
    if (signup) {
      const errors: FieldErrors = {};
      const found = validateAuth('signup', { name: signup.name, email: '', password: '', acceptTerms: signup.acceptTerms });
      if (found.name) errors.name = found.name;
      if (found.terms) errors.terms = found.terms;
      if (Object.keys(errors).length) return { ok: false, errors };
    }
    const { ageGroup, onboarded } = useProfile.getState();
    const body = signup
      ? {
          id_token: idToken,
          name: signup.name.trim(),
          age_group: ageGroup,
          profile: onboarded ? profileForServer() : undefined,
          preferences: preferencesForServer(),
          library: libraryForServer(),
          accept_terms: true,
          terms_version: TERMS_VERSION,
          guardian_consent: useConsent.getState().guardianConsentAt !== null,
          ...geoHints(),
        }
      : { id_token: idToken };
    try {
      const out = await request<AuthOut>('/api/v1/auth/google', { method: 'POST', body });
      await tokens.save(out.tokens);
      await connect(out.user, { newAccount: !!signup });
      return { ok: true, session: remoteSession(out.user) };
    } catch (error) {
      if (error instanceof ApiError && error.status === 409 && error.detail.code === 'signup_required') {
        const email = typeof error.detail.email === 'string' ? error.detail.email : '';
        const name = typeof error.detail.name === 'string' ? error.detail.name : '';
        return { ok: false, errors: {}, signup: { email, name } };
      }
      if (error instanceof ApiError && error.fields.guardian_consent) {
        return { ok: false, errors: {}, message: error.fields.guardian_consent };
      }
      return failure(error);
    }
  },

  /**
   * Sair. Com a API, tenta salvar o que falta na conta antes; se ainda sobrar algo sem
   * conexão, devolve quantas ações se perderiam e só sai com `force`. O progresso da conta
   * sai deste aparelho (continua no servidor e volta ao entrar de novo).
   */
  async signOut({ force = false }: { force?: boolean } = {}): Promise<{ ok: true } | { ok: false; pending: number }> {
    if (!isRemoteAccount(useSession.getState().session)) {
      useSession.getState().signOut();
      return { ok: true };
    }
    await flush();
    // Ações sem salvar, mais as partes da conta (perfil, ajustes, biblioteca) que mudaram sem conexão.
    const pending = useSync.getState().pending.length + unsavedDocs().length;
    if (pending > 0 && !force) return { ok: false, pending };

    const refreshToken = await tokens.refreshToken();
    if (refreshToken) {
      await request('/api/v1/auth/logout', { method: 'POST', body: refreshBody(refreshToken) }).catch(() => undefined);
    }
    await tokens.clear();
    forgetAccountProgress();
    // O que é pessoal também sai daqui: está na conta e volta ao entrar. Os ajustes do aparelho ficam.
    useProfile.getState().reset();
    useLibrary.getState().reset();
    useVideos.getState().reset();
    useConsent.getState().reset();
    useSession.getState().signOut();
    return { ok: true };
  },

  /**
   * Exclui a conta e todo o progresso, no servidor e neste aparelho. Pede a senha de novo —
   * ou, em conta criada com Google, o token de entrar com o Google de novo.
   */
  async deleteAccount(
    proof: { password: string } | { googleIdToken: string },
  ): Promise<{ ok: true } | { ok: false; message: string; wrongPassword: boolean }> {
    const body = 'password' in proof ? { password: proof.password } : { google_id_token: proof.googleIdToken };
    try {
      await authed('/api/v1/me', { method: 'DELETE', body });
    } catch (error) {
      const wrongPassword = error instanceof ApiError && error.status === 403;
      return { ok: false, message: messageOf(error), wrongPassword };
    }
    await tokens.clear();
    forgetAccountProgress();
    useLibrary.getState().reset();
    useProfile.getState().reset();
    useConsent.getState().reset();
    useSession.getState().end('Sua conta foi excluída, com todo o progresso.');
    return { ok: true };
  },

  /** No app final, envia um e-mail com link de redefinição. Ainda não há envio de e-mails. */
  async requestPasswordReset(email: string): Promise<{ ok: boolean; sent: false }> {
    await wait(LATENCY_MS);
    return { ok: !!normalizeEmail(email), sent: false };
  },

  guest(): Session {
    return { kind: 'guest', since: now() };
  },
};
