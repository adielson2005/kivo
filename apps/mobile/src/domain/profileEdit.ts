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

/** Foto do perfil: só PNG ou JPEG, de até 2 MB (o mesmo limite da API, em kivo_api/avatar.py). */
export const PHOTO_MAX_BYTES = 2 * 1024 * 1024;
export const PHOTO_TYPES = ['image/png', 'image/jpeg'] as const;
export const PHOTO_RULE = 'PNG ou JPEG, até 2 MB';

const EXTENSION_TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', jpe: 'image/jpeg' };

/** O que o seletor de fotos informa do arquivo escolhido (cada aparelho informa uma parte). */
export type PhotoFile = { mimeType?: string | null; fileName?: string | null; uri?: string | null; fileSize?: number | null };

/** O tipo do arquivo: o que o aparelho informou, senão pela extensão do nome ou pelo começo do endereço (data:). */
export function photoType(file: PhotoFile): string | null {
  const mime = file.mimeType?.trim().toLowerCase();
  if (mime) return mime === 'image/jpg' || mime === 'image/pjpeg' ? 'image/jpeg' : mime;
  const ext = file.fileName?.split('.').pop()?.toLowerCase();
  if (ext && file.fileName?.includes('.')) return EXTENSION_TYPES[ext] ?? `image/${ext}`;
  const data = /^data:([^;,]+)[;,]/i.exec(file.uri ?? '');
  return data ? data[1].toLowerCase() : null;
}

/**
 * Confere o arquivo escolhido antes de usar. Sem tipo ou tamanho informados (alguns aparelhos
 * não dizem), deixa passar: o app reduz a foto e o servidor confere de novo.
 */
export function photoFileError(file: PhotoFile): string | null {
  const type = photoType(file);
  if (type && !(PHOTO_TYPES as readonly string[]).includes(type)) return 'Use uma foto em PNG ou JPEG.';
  if (file.fileSize != null && file.fileSize > PHOTO_MAX_BYTES) return 'A foto passa de 2 MB. Escolha uma menor.';
  return null;
}
