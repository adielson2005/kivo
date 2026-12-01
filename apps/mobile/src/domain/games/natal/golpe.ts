import type { BaseLevel } from '../level';

/**
 * Promoção ou Golpe? (segurança): no fim do ano chovem "promoções de Natal" falsas. O dono de
 * um link é o nome logo antes do final (.com.br, .com…). O que vem antes dele é só enfeite e
 * qualquer um inventa: "lojapinheiro.com.br.ofertas.shop" é do dono de "ofertas.shop".
 *
 * A pessoa primeiro toca no pedaço do endereço que diz quem é o dono; depois decide.
 * Golpe ou não, a regra é uma só: o dono do link é o site oficial da loja?
 */
export type LinkChannel = 'sms' | 'email' | 'whatsapp' | 'anuncio';
export type LinkCase = {
  id: string;
  channel: LinkChannel;
  from: string;
  message: string;
  url: string;
  /** O endereço oficial da loja (ex.: "lojapinheiro.com.br"). */
  official: string;
  hint: string;
  explanation: string;
};

export type LinkLevel = BaseLevel & { cases: LinkCase[] };

export const LINK_CHANNELS: readonly LinkChannel[] = ['sms', 'email', 'whatsapp', 'anuncio'];

/** Finais conhecidos (do mais longo para o mais curto). */
export const SUFFIXES = [
  'com.br',
  'net.br',
  'org.br',
  'gov.br',
  'app.br',
  'com',
  'net',
  'org',
  'br',
  'shop',
  'store',
  'online',
  'site',
  'xyz',
  'top',
  'info',
  'club',
] as const;

const LABEL = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

export type ParsedLink = {
  scheme: string;
  /** Os pedaços do endereço do site, separados pelos pontos. */
  labels: string[];
  path: string;
  /** Qual pedaço é o dono. */
  owner: number;
  /** Dono + final (ex.: "ofertas.shop"). */
  domain: string;
};

/** Separa o link em pedaços; null se não for um link de site que o jogo entende. */
export function parseLink(url: string): ParsedLink | null {
  const m = url.match(/^(https?):\/\/([^/?#]+)([/?#].*)?$/);
  if (!m) return null;
  const host = m[2] ?? '';
  const labels = host.split('.');
  if (labels.length < 2 || !labels.every((l) => LABEL.test(l))) return null;
  for (const suffix of SUFFIXES) {
    const parts = suffix.split('.');
    if (labels.length <= parts.length) continue;
    if (labels.slice(-parts.length).join('.') !== suffix) continue;
    const owner = labels.length - parts.length - 1;
    return {
      scheme: m[1] ?? 'https',
      labels,
      path: m[3] ?? '',
      owner,
      domain: labels.slice(owner).join('.'),
    };
  }
  return null;
}

/** O endereço oficial é um domínio que o jogo entende (dono + final, sem enfeites)? */
export const validOfficial = (official: string) => parseLink(`https://${official}`)?.domain === official;

export const isScam = (c: Pick<LinkCase, 'url' | 'official'>) => parseLink(c.url)?.domain !== c.official;

export const CHANNEL_NAMES: Record<LinkChannel, string> = {
  sms: 'SMS',
  email: 'E-mail',
  whatsapp: 'Mensagem',
  anuncio: 'Anúncio',
};
