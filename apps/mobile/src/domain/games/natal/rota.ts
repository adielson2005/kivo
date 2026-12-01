import type { BaseLevel } from '../level';

/**
 * Rota da Noite de Natal (grafos): o trenó sai do Polo Norte, passa por todas as casas uma vez
 * e volta. Cada estrada tem a sua distância. A pessoa traça a volta mais curta. Com poucas
 * casas dá para pensar em todas as voltas; com muitas, nem o computador consegue — é um dos
 * problemas mais famosos da computação (o caixeiro-viajante).
 */
export type RouteNode = { id: string; label: string; x: number; y: number };
export type RouteEdge = { a: string; b: string; km: number };

export type RouteMap = {
  id: string;
  /** O primeiro é a largada e a chegada (o Polo Norte). */
  nodes: RouteNode[];
  edges: RouteEdge[];
  hint: string;
  explanation: string;
};

export type RouteLevel = BaseLevel & { maps: RouteMap[] };

export const MIN_NODES = 3;
export const MAX_NODES = 7;

export function edgeKm(map: Pick<RouteMap, 'edges'>, a: string | undefined, b: string | undefined): number | null {
  const e = map.edges.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  return e ? e.km : null;
}

/** Distância de um caminho (null se usa estrada que não existe). */
export function pathKm(map: Pick<RouteMap, 'edges'>, path: readonly string[]): number | null {
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const km = edgeKm(map, path[i - 1], path[i]);
    if (km === null) return null;
    total += km;
  }
  return total;
}

/** A volta completa mais curta (todas as ordens possíveis), ou null se não há volta. */
export function bestTour(map: Pick<RouteMap, 'nodes' | 'edges'>): { km: number; path: string[] } | null {
  const [home, ...rest] = map.nodes.map((n) => n.id);
  if (home === undefined) return null;
  let best: { km: number; path: string[] } | null = null;
  const walk = (path: string[], left: string[]) => {
    if (left.length === 0) {
      const full = [...path, home];
      const km = pathKm(map, full);
      if (km !== null && (best === null || km < best.km)) best = { km, path: full };
      return;
    }
    for (const next of left) {
      if (edgeKm(map, path[path.length - 1], next) === null) continue;
      walk(
        [...path, next],
        left.filter((x) => x !== next),
      );
    }
  };
  walk([home], rest);
  return best;
}

/** Vizinhos que ainda podem entrar na volta a partir do fim do caminho. */
export function nextStops(map: RouteMap, path: readonly string[]): string[] {
  const home = map.nodes[0]?.id ?? '';
  const at = path[path.length - 1];
  const all = map.nodes.length;
  const visitedAll = new Set(path).size === all;
  if (visitedAll) return at !== home && edgeKm(map, at, home) !== null ? [home] : [];
  return map.nodes.map((n) => n.id).filter((id) => id !== home && !path.includes(id) && edgeKm(map, at, id) !== null);
}

export const isClosed = (map: RouteMap, path: readonly string[]) =>
  path.length === map.nodes.length + 1 && path[path.length - 1] === map.nodes[0]?.id;
