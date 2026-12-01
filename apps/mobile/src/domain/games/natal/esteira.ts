import type { BaseLevel } from '../level';

/**
 * Esteira de Presentes (condições): as regras são um se / senão se / senão. Cada presente que
 * chega vai para a saída da PRIMEIRA regra que vale para ele — a ordem das regras importa.
 */
export type GiftColor = 'vermelho' | 'verde' | 'azul' | 'dourado';
export type GiftSize = 'P' | 'M' | 'G';
export type BeltGift = {
  id: string;
  color: GiftColor;
  size: GiftSize;
  weight: number;
  fragile: boolean;
};
export type BeltField = 'cor' | 'tamanho' | 'peso' | 'fragil';
export type BeltOp = '==' | '!=' | '>' | '<' | '>=' | '<=';
export type BeltCond = { field: BeltField; op: BeltOp; value: string | number | boolean } | { all: BeltCond[] } | { any: BeltCond[] };
export type BeltRule = { when: BeltCond | null; to: string };
export type BeltChute = { id: string; label: string };

export type Belt = {
  id: string;
  rules: BeltRule[];
  chutes: BeltChute[];
  gifts: BeltGift[];
  hint: string;
  explanation: string;
};

export type BeltLevel = BaseLevel & { belts: Belt[] };

export const GIFT_COLORS: readonly GiftColor[] = ['vermelho', 'verde', 'azul', 'dourado'];
export const GIFT_SIZES: readonly GiftSize[] = ['P', 'M', 'G'];
export const SIZE_NAMES: Record<GiftSize, string> = {
  P: 'pequeno',
  M: 'médio',
  G: 'grande',
};
export const MAX_WEIGHT = 20;

const fieldValue = (g: BeltGift, field: BeltField) =>
  field === 'cor' ? g.color : field === 'tamanho' ? g.size : field === 'peso' ? g.weight : g.fragile;

export function holds(cond: BeltCond, g: BeltGift): boolean {
  if ('all' in cond) return cond.all.every((c) => holds(c, g));
  if ('any' in cond) return cond.any.some((c) => holds(c, g));
  const v = fieldValue(g, cond.field);
  switch (cond.op) {
    case '==':
      return v === cond.value;
    case '!=':
      return v !== cond.value;
    case '>':
      return v > cond.value;
    case '<':
      return v < cond.value;
    case '>=':
      return v >= cond.value;
    default:
      return v <= cond.value;
  }
}

/** Para onde o presente vai, e por qual regra (índice). */
export function route(belt: Pick<Belt, 'rules'>, g: BeltGift): { to: string; rule: number } {
  const i = belt.rules.findIndex((r) => r.when === null || holds(r.when, g));
  const at = i === -1 ? belt.rules.length - 1 : i;
  return { to: belt.rules[at]?.to ?? '', rule: at };
}

const valueText = (v: string | number | boolean) =>
  typeof v === 'string' ? `"${v}"` : typeof v === 'boolean' ? (v ? 'sim' : 'não') : String(v);

export function condText(c: BeltCond): string {
  if ('all' in c) return c.all.map(condText).join(' e ');
  if ('any' in c) return c.any.map(condText).join(' ou ');
  return `${c.field} ${c.op} ${valueText(c.value)}`;
}

/** As regras como pseudocódigo, duas linhas por regra. */
export function beltLines(belt: Pick<Belt, 'rules' | 'chutes'>): string[] {
  const label = (id: string) => belt.chutes.find((c) => c.id === id)?.label ?? id;
  return belt.rules.flatMap((r, i) => {
    const head = r.when === null ? 'senão:' : `${i === 0 ? 'se' : 'senão se'} ${condText(r.when)}:`;
    return [head, `    vai para ${label(r.to)}`];
  });
}

export const giftText = (g: BeltGift) =>
  `Presente ${g.color}, ${SIZE_NAMES[g.size]}, ${g.weight} quilo${g.weight === 1 ? '' : 's'}, ${g.fragile ? 'frágil' : 'não frágil'}.`;
