/**
 * Direitos do titular (LGPD, art. 18) dentro do app: baixar todos os seus dados.
 *
 * - Conta da API: o servidor monta o arquivo com tudo o que está guardado (GET /api/v1/me/export).
 * - Visitante ou conta só deste aparelho: o arquivo é montado com o que está aqui.
 */
import { Platform, Share } from 'react-native';

import { useConsent } from '@/store/consent';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { isRemoteAccount, useSession } from '@/store/session';

import { authed, messageOf } from './api';
import { libraryForServer, preferencesForServer, profileForServer } from './accountData';

const FILE_NAME = 'kivo-lab-meus-dados.json';

/** O que está guardado neste aparelho, no mesmo espírito do arquivo do servidor. */
export function localData(): Record<string, unknown> {
  const session = useSession.getState().session;
  const consent = useConsent.getState();
  const progress = useProgress.getState();
  return {
    formato: 'kivo-lab/meus-dados@1',
    gerado_em: new Date().toISOString(),
    onde: 'Somente neste aparelho (nada disto está no servidor).',
    conta: session?.kind === 'account' ? { name: session.name, email: session.email } : { tipo: 'visitante' },
    consentimentos: {
      termos_versao: consent.termsVersion,
      termos_aceitos_em: consent.acceptedAt,
      responsavel_autorizou_em: consent.guardianConsentAt,
    },
    faixa_etaria: useProfile.getState().ageGroup,
    perfil_de_estudo: useProfile.getState().onboarded ? profileForServer() : null,
    preferencias: preferencesForServer(),
    biblioteca: libraryForServer(),
    progresso: {
      xp: progress.xp,
      aulas_concluidas: progress.completedLessons,
      atividades: progress.activities.map((a) => ({ id: a.id, tipo: a.type, item: a.refId, quando: a.at, xp: a.xp })),
    },
  };
}

function download(json: string) {
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = FILE_NAME;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Baixa (web) ou compartilha (celular) o arquivo com todos os dados. */
export async function exportMyData(): Promise<{ ok: true } | { ok: false; message: string }> {
  let data: unknown;
  try {
    data = isRemoteAccount(useSession.getState().session) ? await authed('/api/v1/me/export') : localData();
  } catch (error) {
    return { ok: false, message: messageOf(error) };
  }
  const json = JSON.stringify(data, null, 2);
  if (Platform.OS === 'web') {
    download(json);
  } else {
    // No celular, o sistema oferece salvar em Arquivos, mandar por e-mail etc.
    await Share.share({ title: FILE_NAME, message: json }).catch(() => undefined);
  }
  return { ok: true };
}
