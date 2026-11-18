/**
 * Validação de "Editar perfil" — as mesmas regras e mensagens da API
 * (services/api/src/kivo_api/validation.py). O app confere antes de enviar; o servidor, de novo.
 */
import { nameError } from './auth';

export const USERNAME_MAX = 20;
export const BIO_MAX = 160;

const USERNAME = /^[a-z0-9](?:[a-z0-9._]{1,18})[a-z0-9]$/;
const RESERVED = new Set([
  'admin',
  'administrador',
  'suporte',
  'support',
  'kivo',
  'kivolab',
  'kivo.lab',
  'kivo_lab',
  'equipe',
  'moderador',
  'root',
  'sistema',
  'oficial',
  'dora',
]);

export type ProfileField = 'name' | 'username' | 'bio';
export type ProfileErrors = Partial<Record<ProfileField | 'image', string>>;

export const normalizeUsername = (username: string) => username.trim().replace(/^@+/, '').toLowerCase();

export function usernameError(username: string): string | null {
  const u = normalizeUsername(username);
  if (!u) return 'Escolha um nome de usuário.';
  if (u.length < 3) return 'Use pelo menos 3 caracteres.';
  if (u.length > USERNAME_MAX) return `Use até ${USERNAME_MAX} caracteres.`;
  if (!USERNAME.test(u)) return 'Use só letras sem acento, números, ponto e _ (começando e terminando com letra ou número).';
  if (u.includes('..') || u.includes('__')) return 'Não repita ponto ou _ seguidos.';
  if (RESERVED.has(u)) return 'Esse nome de usuário é reservado. Escolha outro.';
  return null;
}

export function bioError(bio: string): string | null {
  return bio.trim().length > BIO_MAX ? `Use até ${BIO_MAX} caracteres.` : null;
}

/** Confere o formulário. O nome de usuário e o "sobre você" são opcionais (vazio apaga). */
export function validateProfile(input: { name: string; username: string; bio: string }): ProfileErrors {
  const errors: ProfileErrors = {};
  const name = nameError(input.name);
  if (name) errors.name = name;
  if (normalizeUsername(input.username)) {
    const username = usernameError(input.username);
    if (username) errors.username = username;
  }
  const bio = bioError(input.bio);
  if (bio) errors.bio = bio;
  return errors;
}
