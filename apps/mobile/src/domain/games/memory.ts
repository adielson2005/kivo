/**
 * Motor do jogo "Memória Tecnológica": ligar cada palavra ao seu significado.
 * Não é o jogo de cartas viradas — nada fica escondido. A memória exercitada
 * é a do vocabulário, sem exigir lembrar posições (mais acessível).
 */
export type MemoryPair = {
  id: string;
  term: string;
  meaning: string;
  /** Termo do dicionário, usado como dica e para revisar depois. */
  termId?: string;
};

export type MemoryLevel = {
  id: string;
  title: string;
  concept: string;
  conceptId: string;
  story: string;
  pairs: MemoryPair[];
  success: string;
  xp: number;
};

/** Palavra e significado combinam quando pertencem ao mesmo par. */
export function isMatch(termPairId: string, meaningPairId: string): boolean {
  return termPairId === meaningPairId;
}

/** A fase termina quando todos os pares foram ligados. */
export function allMatched(level: MemoryLevel, matched: string[]): boolean {
  return level.pairs.every((p) => matched.includes(p.id));
}
