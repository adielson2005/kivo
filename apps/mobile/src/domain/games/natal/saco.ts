import type { BaseLevel } from '../level';

/**
 * Saco do Noel (otimização): o saco aguenta um peso máximo e cada presente tem peso e alegria.
 * A pessoa escolhe os presentes que dão a maior alegria sem passar do peso. Pegar sempre o
 * "melhor" primeiro nem sempre dá o melhor total: é preciso comparar combinações.
 */
export type GiftIcon = 'bicicleta' | 'boneca' | 'livro' | 'bola' | 'jogo' | 'urso' | 'patins' | 'violao' | 'trem' | 'tinta';
export const GIFT_ICONS: readonly GiftIcon[] = [
  'bicicleta',
  'boneca',
  'livro',
  'bola',
  'jogo',
  'urso',
  'patins',
  'violao',
  'trem',
  'tinta',
];

export type SackGift = {
  id: string;
  name: string;
  icon: GiftIcon;
  weight: number;
  joy: number;
};

export type Sack = {
  id: string;
  capacity: number;
  gifts: SackGift[];
  hint: string;
  explanation: string;
};

export type SackLevel = BaseLevel & { sacks: Sack[] };

export const MIN_GIFTS = 3;
export const MAX_GIFTS = 7;
export const MAX_GIFT_WEIGHT = 20;
export const MAX_JOY = 50;
export const MAX_CAPACITY = 60;

export const total = (gifts: readonly SackGift[], picked: readonly string[]) =>
  gifts
    .filter((g) => picked.includes(g.id))
    .reduce((acc, g) => ({ weight: acc.weight + g.weight, joy: acc.joy + g.joy }), { weight: 0, joy: 0 });

/** A melhor escolha (testa todas as combinações: no máximo 128). */
export function bestPick(sack: Pick<Sack, 'capacity' | 'gifts'>): {
  joy: number;
  weight: number;
  picked: string[];
} {
  let best = { joy: 0, weight: 0, picked: [] as string[] };
  const n = sack.gifts.length;
  for (let mask = 0; mask < 1 << n; mask++) {
    const picked = sack.gifts.filter((_, i) => mask & (1 << i)).map((g) => g.id);
    const t = total(sack.gifts, picked);
    if (t.weight <= sack.capacity && (t.joy > best.joy || (t.joy === best.joy && t.weight < best.weight))) best = { ...t, picked };
  }
  return best;
}

/** O jeito guloso: pega os de mais alegria primeiro enquanto couber. Serve para mostrar que falha. */
export function greedyPick(sack: Pick<Sack, 'capacity' | 'gifts'>): string[] {
  const picked: string[] = [];
  let weight = 0;
  for (const g of [...sack.gifts].sort((a, b) => b.joy - a.joy)) {
    if (weight + g.weight <= sack.capacity) {
      picked.push(g.id);
      weight += g.weight;
    }
  }
  return picked;
}
