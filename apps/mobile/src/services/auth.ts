/**
 * Contas — fronteira com o futuro servidor.
 *
 * AINDA NÃO HÁ SERVIDOR (Fase 5: FastAPI, senha com Argon2id, tokens com
 * rotação guardados no Expo SecureStore). Até lá, "entrar" e "criar conta"
 * validam os campos e criam uma sessão só neste aparelho:
 *  - a senha é usada apenas para validar o formato e é descartada — nunca é guardada;
 *  - nenhum dado sai do aparelho e nenhum e-mail é enviado;
 *  - a tela de entrada avisa isso com todas as letras.
 * Quando a API existir, só este arquivo muda: a tela já trata erros por campo.
 */
import { type FieldErrors, nameFromEmail, normalizeEmail, validateAuth } from '@/domain/auth';
import type { Session } from '@/store/session';

export type AuthResult = { ok: true; session: Session } | { ok: false; errors: FieldErrors };

/** Simula o tempo de resposta de uma rede, para a interface mostrar o "conferindo". */
const LATENCY_MS = 700;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const now = () => new Date().toISOString();

export const auth = {
  async signIn(input: { email: string; password: string }): Promise<AuthResult> {
    const errors = validateAuth('signin', input);
    if (Object.keys(errors).length) return { ok: false, errors };
    await wait(LATENCY_MS);
    const email = normalizeEmail(input.email);
    return { ok: true, session: { kind: 'account', name: nameFromEmail(email), email, since: now(), local: true } };
  },

  async signUp(input: { name: string; email: string; password: string }): Promise<AuthResult> {
    const errors = validateAuth('signup', input);
    if (Object.keys(errors).length) return { ok: false, errors };
    await wait(LATENCY_MS);
    return {
      ok: true,
      session: { kind: 'account', name: input.name.trim(), email: normalizeEmail(input.email), since: now(), local: true },
    };
  },

  /** No app final, envia um e-mail com link de redefinição. Aqui, nada é enviado. */
  async requestPasswordReset(email: string): Promise<{ ok: boolean; sent: false }> {
    await wait(LATENCY_MS);
    return { ok: !!normalizeEmail(email), sent: false };
  },

  guest(): Session {
    return { kind: 'guest', since: now() };
  },
};
