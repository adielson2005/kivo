import type { BaseLevel } from './level';

/**
 * Máquina de Estados: um aparelho que está sempre num estado (porta trancada, aberta…) e muda
 * com eventos (girar a chave, empurrar). A pessoa dispara eventos até chegar ao estado pedido.
 * Evento que não vale no estado atual: nada acontece (e conta como passo).
 */
export type StateMachine = {
  id: string;
  ask: string;
  states: { id: string; label: string }[];
  transitions: { from: string; event: string; to: string }[];
  start: string;
  goal: string;
  hint: string;
  explanation: string;
};

export type StatesLevel = BaseLevel & { machines: StateMachine[] };

export const eventsOf = (m: Pick<StateMachine, 'transitions'>) => [...new Set(m.transitions.map((t) => t.event))];

export const step = (m: Pick<StateMachine, 'transitions'>, from: string, event: string) =>
  m.transitions.find((t) => t.from === from && t.event === event)?.to ?? null;

/** Menor número de eventos do começo até o estado pedido (`null`: não dá para chegar). */
export function shortest(m: Pick<StateMachine, 'transitions' | 'start' | 'goal'>): number | null {
  const seen = new Map<string, number>([[m.start, 0]]);
  const queue = [m.start];
  while (queue.length) {
    const at = queue.shift() as string;
    if (at === m.goal) return seen.get(at) ?? 0;
    for (const t of m.transitions.filter((x) => x.from === at)) {
      if (seen.has(t.to)) continue;
      seen.set(t.to, (seen.get(at) ?? 0) + 1);
      queue.push(t.to);
    }
  }
  return null;
}
