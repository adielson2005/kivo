/**
 * Regras dos formulários de entrada e cadastro. Funções puras: a mesma
 * validação será repetida no servidor (Fase 5) — o app só ajuda a pessoa
 * a corrigir antes de enviar, com mensagens claras e sem culpa.
 */

export type AuthMode = 'signin' | 'signup';
export type AuthField = 'name' | 'email' | 'password';
/** `terms`: a caixinha dos Termos e da Política (só no cadastro). */
export type FieldErrors = Partial<Record<AuthField | 'terms', string>>;

/** A mesma frase da API (services/api/src/kivo_api/routers/auth.py). */
export const TERMS_REQUIRED = 'Para criar a conta, marque que leu e aceita os Termos de Uso e a Política de Privacidade.';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Senhas que aparecem em todo vazamento: recusadas mesmo tendo 8+ caracteres. */
const COMMON = new Set([
  '12345678',
  '123456789',
  '1234567890',
  '87654321',
  'password',
  'password1',
  'senha123',
  'senha1234',
  'qwerty123',
  'abc12345',
  'abcd1234',
  'iloveyou',
  '11111111',
  '00000000',
  'kivolab123',
]);

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function emailError(email: string): string | null {
  const e = email.trim();
  if (!e) return 'Digite seu e-mail.';
  if (!e.includes('@')) return 'Falta o @ no e-mail.';
  if (/\s/.test(e)) return 'O e-mail não pode ter espaços.';
  if (!EMAIL.test(e)) return 'Confira o final do e-mail (ex.: nome@gmail.com).';
  return null;
}

export function nameError(name: string): string | null {
  const n = name.trim();
  if (!n) return 'Como podemos te chamar?';
  if (n.length > 24) return 'Use até 24 caracteres.';
  return null;
}

export type Strength = { score: 0 | 1 | 2 | 3 | 4; label: string; tip: string | null };

/** Força da senha (0–4) com uma dica concreta do que melhorar. */
export function passwordStrength(password: string): Strength {
  if (!password) return { score: 0, label: 'Sem senha', tip: 'Use pelo menos 8 caracteres.' };
  const hasLetter = /[a-zA-ZÀ-ÿ]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^a-zA-ZÀ-ÿ\d]/.test(password);
  const hasUpperAndLower = /[a-zà-ÿ]/.test(password) && /[A-ZÀ-Ý]/.test(password);
  if (COMMON.has(password.toLowerCase())) return { score: 1, label: 'Fraca', tip: 'Essa senha é muito comum. Escolha outra.' };
  if (password.length < 8) return { score: 1, label: 'Fraca', tip: 'Use pelo menos 8 caracteres.' };
  let score = 1;
  if (hasLetter && hasNumber) score++;
  if (password.length >= 12) score++;
  if (hasSymbol || hasUpperAndLower) score++;
  const s = Math.min(4, score) as Strength['score'];
  const tip =
    !hasLetter || !hasNumber
      ? 'Misture letras e números.'
      : password.length < 12
        ? 'Com 12 caracteres ou mais, fica bem mais segura.'
        : !hasSymbol && !hasUpperAndLower
          ? 'Um símbolo ou uma letra maiúscula deixa ainda melhor.'
          : null;
  return { score: s, label: ['Sem senha', 'Fraca', 'Razoável', 'Boa', 'Forte'][s], tip };
}

export function passwordError(password: string, mode: AuthMode): string | null {
  if (!password) return mode === 'signin' ? 'Digite sua senha.' : 'Crie uma senha.';
  if (mode === 'signin') return null;
  if (password.length < 8) return 'Use pelo menos 8 caracteres.';
  if (COMMON.has(password.toLowerCase())) return 'Essa senha é muito comum. Escolha outra.';
  if (!/[a-zA-ZÀ-ÿ]/.test(password) || !/\d/.test(password)) return 'Misture letras e números.';
  return null;
}

/** Erros por campo; objeto vazio = pode enviar. */
export function validateAuth(
  mode: AuthMode,
  fields: { name?: string; email: string; password: string; acceptTerms?: boolean },
): FieldErrors {
  const errors: FieldErrors = {};
  if (mode === 'signup') {
    const n = nameError(fields.name ?? '');
    if (n) errors.name = n;
  }
  const e = emailError(fields.email);
  if (e) errors.email = e;
  const p = passwordError(fields.password, mode);
  if (p) errors.password = p;
  if (mode === 'signup' && !fields.acceptTerms) errors.terms = TERMS_REQUIRED;
  return errors;
}

/** Ordem dos campos na tela: o primeiro com erro recebe o foco. */
export function firstErrorField(mode: AuthMode, errors: FieldErrors): AuthField | null {
  const order: AuthField[] = mode === 'signup' ? ['name', 'email', 'password'] : ['email', 'password'];
  return order.find((f) => errors[f]) ?? null;
}

/** "ana.souza@x.com" → "Ana": um nome para cumprimentar quando a pessoa só entrou com e-mail. */
export function nameFromEmail(email: string): string {
  const local = normalizeEmail(email).split('@')[0] ?? '';
  const first = local.split(/[._\-+\d]+/).find(Boolean) ?? '';
  return first ? first.charAt(0).toUpperCase() + first.slice(1, 24) : '';
}
