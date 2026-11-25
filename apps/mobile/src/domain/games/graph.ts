import type { BaseLevel } from './level';

export type GraphNode = { id: string; label: string; x: number; y: number };
export type GraphEdge = { from: string; to: string; cost: number };

export type GraphMap = {
  id: string;
  /** Posições de 0 a 100 (x da esquerda, y de cima). */
  nodes: GraphNode[];
  edges: GraphEdge[];
  start: string;
  end: string;
  hint: string;
  explanation: string;
};

export type GraphLevel = BaseLevel & { maps: GraphMap[] };

export const MIN_NODES = 3;
export const MAX_NODES = 8;
export const MAX_COST = 99;

/** Custo da ligação entre dois pontos (as ligações valem nos dois sentidos), ou null. */
export function edgeCost(map: Pick<GraphMap, 'edges'>, a: string, b: string): number | null {
  const e = map.edges.find((x) => (x.from === a && x.to === b) || (x.from === b && x.to === a));
  return e ? e.cost : null;
}

export function pathCost(map: Pick<GraphMap, 'edges'>, path: readonly string[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += edgeCost(map, path[i - 1], path[i]) ?? 0;
  return total;
}

/** Menor custo de `start` até `end` (Dijkstra), ou null se não há caminho. */
export function cheapest(map: Pick<GraphMap, 'nodes' | 'edges' | 'start' | 'end'>): number | null {
  const dist = new Map<string, number>(map.nodes.map((n) => [n.id, Infinity]));
  const done = new Set<string>();
  dist.set(map.start, 0);
  for (;;) {
    let here: string | null = null;
    for (const [id, d] of dist) if (!done.has(id) && d < Infinity && (here === null || d < dist.get(here)!)) here = id;
    if (here === null) return null;
    if (here === map.end) return dist.get(here)!;
    done.add(here);
    for (const e of map.edges) {
      const other = e.from === here ? e.to : e.to === here ? e.from : null;
      if (other !== null && dist.has(other)) dist.set(other, Math.min(dist.get(other)!, dist.get(here)! + e.cost));
    }
  }
}
