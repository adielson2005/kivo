import type { BaseLevel } from './level';

export const FLOW_KINDS = ['start', 'action', 'decision', 'end'] as const;
export type FlowKind = (typeof FLOW_KINDS)[number];

/**
 * Siga o Fluxograma: cada bloco faz uma coisa. Decisão pergunta (Sim ou Não) e, nesta partida,
 * `answer` diz o que vale para a entrada do desafio.
 */
export type FlowNode = {
  id: string;
  kind: FlowKind;
  text: string;
  next?: string;
  yes?: string;
  no?: string;
  answer?: boolean;
};

export type FlowChart = {
  id: string;
  /** O dado que entra (ex.: "Nota = 6"). */
  input: string;
  start: string;
  nodes: FlowNode[];
  hint: string;
  explanation: string;
};

export type FlowLevel = BaseLevel & { charts: FlowChart[] };

export const MAX_FLOW_STEPS = 20;

/** O caminho certo do começo ao fim, ou `null` se ele não chega a um fim (laço, bloco faltando). */
export function flowPath(chart: Pick<FlowChart, 'start' | 'nodes'>): FlowNode[] | null {
  const byId = new Map(chart.nodes.map((n) => [n.id, n]));
  const path: FlowNode[] = [];
  let at = byId.get(chart.start);
  while (at && path.length <= MAX_FLOW_STEPS) {
    path.push(at);
    if (at.kind === 'end') return path;
    const to = at.kind === 'decision' ? (at.answer ? at.yes : at.no) : at.next;
    at = to ? byId.get(to) : undefined;
  }
  return null;
}
