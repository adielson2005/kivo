/**
 * Editar o perfil: nome, nome de usuário (@), "sobre você" e foto.
 *
 * - Conta da API: cada mudança vai na hora para o servidor (`PATCH /api/v1/me`,
 *   `PUT`/`DELETE /api/v1/me/avatar`), que confere de novo (nome de usuário único, foto refeita
 *   sem metadados). Só depois de o servidor aceitar, o app mostra o novo.
 * - Conta só deste aparelho ou visitante: fica tudo aqui.
 *
 * Crianças (até 12 anos): sem foto e sem "sobre você" (LGPD: só o necessário). O nome de
 * usuário é só para contas.
 */
import { type ProfileErrors, normalizeUsername, validateProfile } from '@/domain/profileEdit';
import { useProfile } from '@/store/profile';
import { isRemoteAccount, useSession } from '@/store/session';

import type { ServerUser } from './accountData';
import { ApiError, authed, messageOf } from './api';
import { apiUrl } from './config';
import { tokens } from './tokens';

export type EditResult = { ok: true } | { ok: false; errors: ProfileErrors; message?: string };

const FIELDS = ['name', 'username', 'bio', 'image'] as const;

function failure(error: unknown): EditResult {
  if (error instanceof ApiError) {
    const errors: ProfileErrors = {};
    for (const f of FIELDS) if (error.fields[f]) errors[f] = error.fields[f];
    return { ok: false, errors, message: Object.keys(errors).length ? undefined : error.message };
  }
  return { ok: false, errors: {}, message: messageOf(error) };
}

const isKid = () => useProfile.getState().ageGroup === 'kids';

/** O nome aparece na conta (sessão) e no perfil (como o app chama a pessoa). */
function applyName(name: string) {
  const { session, start } = useSession.getState();
  if (session?.kind === 'account' && session.name !== name) start({ ...session, name });
  useProfile.getState().update({ nickname: name });
}

export const profileEdit = {
  async save(input: { name: string; username: string; bio: string }): Promise<EditResult> {
    const kid = isKid();
    const session = useSession.getState().session;
    const account = session?.kind === 'account';
    const values = {
      name: input.name.trim(),
      username: account ? normalizeUsername(input.username) : '',
      bio: kid ? '' : input.bio.trim(),
    };
    const errors = validateProfile(values);
    if (Object.keys(errors).length) return { ok: false, errors };

    if (isRemoteAccount(session)) {
      try {
        const user = await authed<ServerUser>('/api/v1/me', {
          method: 'PATCH',
          body: { name: values.name, username: values.username || null, ...(kid ? {} : { bio: values.bio || null }) },
        });
        applyName(user.name);
        useProfile.getState().update({ username: user.username ?? '', bio: user.bio ?? '' });
        return { ok: true };
      } catch (error) {
        return failure(error);
      }
    }
    applyName(values.name);
    useProfile.getState().update({ username: values.username, bio: values.bio });
    return { ok: true };
  },

  /** `image`: a foto já reduzida (data URL JPEG, ver services/photo). */
  async setPhoto(image: string): Promise<EditResult> {
    if (isKid()) return { ok: false, errors: {}, message: 'Contas de crianças usam o mascote como foto.' };
    if (isRemoteAccount(useSession.getState().session)) {
      try {
        const out = await authed<{ avatar_version: string; image: string }>('/api/v1/me/avatar', {
          method: 'PUT',
          body: { image },
        });
        useProfile.getState().update({ avatar: out.image, avatarVersion: out.avatar_version });
        return { ok: true };
      } catch (error) {
        return failure(error);
      }
    }
    useProfile.getState().update({ avatar: image, avatarVersion: null });
    return { ok: true };
  },

  async removePhoto(): Promise<EditResult> {
    if (isRemoteAccount(useSession.getState().session)) {
      try {
        await authed('/api/v1/me/avatar', { method: 'DELETE' });
      } catch (error) {
        return failure(error);
      }
    }
    useProfile.getState().update({ avatar: null, avatarVersion: null });
    return { ok: true };
  },
};

/**
 * Ao entrar na conta (ou em outro aparelho): traz o nome de usuário, o "sobre você" e, se a
 * foto mudou, baixa a foto nova. Sem conexão, fica a que já estava aqui.
 */
export async function settleProfileExtras(user: ServerUser): Promise<void> {
  useProfile.getState().update({
    username: user.username ?? '',
    bio: user.bio ?? '',
    publicId: user.public_id ?? null,
    documentRequired: user.document_required ?? false,
    documentMasked: user.document_masked ?? null,
    documentWaiverPending: user.document_waiver_pending ?? false,
  });
  const version = user.avatar_version ?? null;
  const { avatarVersion } = useProfile.getState();
  if (!version) {
    useProfile.getState().update({ avatar: null, avatarVersion: null });
    return;
  }
  if (version === avatarVersion) return;
  const image = await downloadPhoto();
  if (image) useProfile.getState().update({ avatar: image, avatarVersion: version });
}

/** GET /me/avatar devolve a imagem (não JSON): vira data URL para guardar e mostrar. */
async function downloadPhoto(): Promise<string | null> {
  const base = apiUrl();
  const token = tokens.access();
  if (base === null || !token) return null;
  try {
    const response = await fetch(`${base}/api/v1/me/avatar`, { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}
