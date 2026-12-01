import type { BaseLevel } from '../level';

/**
 * Quem Comeu os Biscoitos? (lógica): os biscoitos do Papai Noel sumiram. Cada suspeito diz uma
 * frase e a regra diz quantos estão mentindo. Só um culpado deixa a conta de mentiras certa —
 * é testar cada hipótese e ver se as frases ficam verdadeiras ou falsas.
 */
export type SuspectKind = 'duende' | 'rena' | 'gato' | 'boneco';
export type Suspect = { id: string; name: string; kind: SuspectKind };
export type Claim = { is: string } | { not: string } | { and: [Claim, Claim] } | { or: [Claim, Claim] };
export type Statement = { by: string; claim: Claim };

export type Mystery = {
  id: string;
  suspects: Suspect[];
  statements: Statement[];
  /** Quantas frases são mentira. */
  liars: number;
  hint: string;
  explanation: string;
};

export type MysteryLevel = BaseLevel & { mysteries: Mystery[] };

export const SUSPECT_KINDS: readonly SuspectKind[] = ['duende', 'rena', 'gato', 'boneco'];

export function truth(claim: Claim, culprit: string): boolean {
  if ('is' in claim) return claim.is === culprit;
  if ('not' in claim) return claim.not !== culprit;
  if ('and' in claim) return truth(claim.and[0], culprit) && truth(claim.and[1], culprit);
  return truth(claim.or[0], culprit) || truth(claim.or[1], culprit);
}

/** Quantas frases seriam mentira se o culpado fosse `culprit`. */
export const liesIf = (m: Pick<Mystery, 'statements'>, culprit: string) => m.statements.filter((s) => !truth(s.claim, culprit)).length;

/** Os suspeitos que fecham a conta de mentiras (o mistério bom tem só um). */
export const culprits = (m: Pick<Mystery, 'suspects' | 'statements' | 'liars'>) =>
  m.suspects.filter((s) => liesIf(m, s.id) === m.liars).map((s) => s.id);

/** Quem mentiu, se o culpado for `culprit`. */
export const liarsIf = (m: Pick<Mystery, 'statements'>, culprit: string) =>
  m.statements.filter((s) => !truth(s.claim, culprit)).map((s) => s.by);

/** Profundidade das frases (e/ou dentro de e/ou). */
export function claimDepth(c: Claim): number {
  if ('and' in c) return 1 + Math.max(claimDepth(c.and[0]), claimDepth(c.and[1]));
  if ('or' in c) return 1 + Math.max(claimDepth(c.or[0]), claimDepth(c.or[1]));
  return 0;
}

export const claimRefs = (c: Claim): string[] =>
  'is' in c ? [c.is] : 'not' in c ? [c.not] : 'and' in c ? c.and.flatMap(claimRefs) : c.or.flatMap(claimRefs);

/** A frase como o suspeito fala: "Não fui eu", "Foi Pipoca", "Não foi Faísca e não fui eu". */
export function claimText(c: Claim, speaker: string, names: Record<string, string>): string {
  const part = (x: Claim): string => {
    if ('is' in x) return x.is === speaker ? 'fui eu' : `foi ${names[x.is] ?? x.is}`;
    if ('not' in x) return x.not === speaker ? 'não fui eu' : `não foi ${names[x.not] ?? x.not}`;
    if ('and' in x) return `${part(x.and[0])} e ${part(x.and[1])}`;
    return `${part(x.or[0])} ou ${part(x.or[1])}`;
  };
  const s = part(c);
  return `${s.charAt(0).toUpperCase()}${s.slice(1)}.`;
}

export function liarsRule(liars: number, total: number): string {
  if (liars === 0) return 'Todos estão dizendo a verdade.';
  if (liars === total) return 'Todos estão mentindo.';
  if (liars === 1) return 'Exatamente um está mentindo.';
  if (liars === total - 1) return 'Só um diz a verdade.';
  return `Exatamente ${liars} estão mentindo.`;
}
