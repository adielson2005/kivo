import type { BaseLevel } from './level';

/** O desenho de cada destino na tela. */
export const NET_KINDS = ['laptop', 'phone', 'printer', 'tv', 'server', 'office', 'internet'] as const;
export type NetKind = (typeof NET_KINDS)[number];

/** Um destino possível do pacote: um aparelho (com IP) ou uma saída do roteador (sem IP). */
export type NetTarget = { id: string; name: string; kind: NetKind; ip?: string };

/** Regra do roteador: IPs que começam com `prefix` vão para `to`. `*` = qualquer outro. */
export type NetRoute = { prefix: string; to: string };

/** Agenda de nomes (DNS): o nome que a gente lê e o número que a rede usa. */
export type NetName = { name: string; ip: string };

export type NetPacket = {
  id: string;
  /** O que vai no pacote ("Trabalho para imprimir"). */
  what: string;
  /** Para onde: um IP ou um nome da agenda. */
  to: string;
  hint: string;
  explanation: string;
};

export type NetworkLevel = BaseLevel & { targets: NetTarget[]; routes: NetRoute[]; dns: NetName[]; packets: NetPacket[] };

/** IPv4: quatro números de 0 a 255 separados por ponto. */
export function isIp(text: string): boolean {
  const parts = text.split('.');
  return parts.length === 4 && parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255);
}

/** Começo de IP ("10.0.1.") ou `*`. */
export function isPrefix(text: string): boolean {
  if (text === '*') return true;
  if (!text.endsWith('.')) return false;
  const parts = text.slice(0, -1).split('.');
  return parts.length >= 1 && parts.length <= 3 && parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255);
}

/** O IP do destino: ele mesmo, ou o que a agenda de nomes diz. */
export function resolve(level: Pick<NetworkLevel, 'dns'>, to: string): string | null {
  if (isIp(to)) return to;
  return level.dns.find((d) => d.name === to.trim().toLowerCase())?.ip ?? null;
}

/**
 * Para onde o roteador manda o pacote: o aparelho com aquele IP; se não for de nenhum, a
 * primeira regra que combina com o começo do IP. `null` = o pacote não tem para onde ir.
 */
export function deliver(level: Pick<NetworkLevel, 'targets' | 'routes' | 'dns'>, to: string): string | null {
  const ip = resolve(level, to);
  if (!ip) return null;
  const direct = level.targets.find((t) => t.ip === ip);
  if (direct) return direct.id;
  return level.routes.find((r) => r.prefix === '*' || ip.startsWith(r.prefix))?.to ?? null;
}
