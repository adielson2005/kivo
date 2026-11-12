import type { MascotFace, MascotPose } from '@/components/mascot/mascotSvg';

import type { AuthField, AuthMode } from './auth';

export type LoginStatus = 'idle' | 'loading' | 'success';

export type LoginMood = { pose: MascotPose; face: MascotFace; peek: boolean; line: string };

type State = {
  mode: AuthMode;
  focus: AuthField | null;
  showPassword: boolean;
  status: LoginStatus;
  /** Primeiro erro do formulário, se houver. */
  error?: string | null;
  name?: string;
  /** Destaque que a pessoa tocou (ex.: "5 mini-jogos"): o mascote aponta e explica. */
  tip?: string | null;
};

/**
 * O que o mascote faz e diz na tela de entrada. Ele acompanha a pessoa:
 * cumprimenta, "anota" o e-mail, tampa os olhos na senha (e espia, com um
 * alerta de segurança, se a senha estiver visível), ajuda no erro e comemora.
 */
export function loginMood(s: State): LoginMood {
  if (s.status === 'success') {
    return { pose: 'celebrate', face: 'joy', peek: false, line: s.name ? `Tudo certo, ${s.name}! Vamos nessa.` : 'Tudo certo! Vamos nessa.' };
  }
  if (s.status === 'loading') return { pose: 'laptop', face: 'focus', peek: false, line: 'Conferindo…' };
  if (s.error) return { pose: 'think', face: 'think', peek: false, line: `Quase! ${s.error}` };
  if (s.focus === 'password') {
    return s.showPassword
      ? { pose: 'cover', face: 'curious', peek: true, line: 'Senha à mostra! Confira se ninguém está olhando a sua tela.' }
      : { pose: 'cover', face: 'curious', peek: false, line: 'Pode digitar, eu não estou olhando!' };
  }
  if (s.focus === 'email') return { pose: 'laptop', face: 'focus', peek: false, line: 'Anotando… pode digitar com calma.' };
  if (s.focus === 'name') return { pose: 'wave', face: 'joy', peek: false, line: 'Como posso te chamar?' };
  if (s.tip) return { pose: 'point', face: 'wink', peek: false, line: s.tip };
  return s.mode === 'signup'
    ? { pose: 'thumbsUp', face: 'happy', peek: false, line: 'Bora criar sua conta? É grátis e leva um minutinho.' }
    : { pose: 'wave', face: 'happy', peek: false, line: 'Oi! Que bom te ver por aqui.' };
}
