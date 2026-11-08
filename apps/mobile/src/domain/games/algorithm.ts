/**
 * Motor do jogo "Organize o Algoritmo".
 *
 * Duas formas de validar uma fase:
 *  - `rules`: pares "A antes de B". Permite várias ordens corretas (ensina dependências).
 *  - `solution` estrita: para estruturas com recuo (se/senão, laços, código).
 * Blocos "distratores" não pertencem ao algoritmo e ensinam o que NÃO fazer.
 */
import type { CodeLang } from '../highlight';

export type AlgorithmBlock = {
  id: string;
  text: string;
  /** Recuo visual (0 = nível principal, 1 = dentro de se/senão/laço). */
  indent?: 0 | 1;
  distractor?: boolean;
  /** Dica exibida quando o bloco está no lugar errado (ou é distrator). */
  hint: string;
};

export type OrderRule = { before: string; after: string; why: string };

export type AlgorithmLevel = {
  id: string;
  title: string;
  concept: string;
  conceptId: string;
  story: string;
  lang: CodeLang;
  blocks: AlgorithmBlock[];
  /** Ordem canônica (uma das corretas). */
  solution: string[];
  /** Se presente, valida por dependências em vez da ordem exata. */
  rules?: OrderRule[];
  success: string;
  xp: number;
};

export type SlotState = 'ok' | 'wrong';

export type CheckResult = {
  correct: boolean;
  slots: SlotState[];
  /** Primeiro problema encontrado, com explicação. */
  issue?: { blockId: string; message: string };
};

export function requiredCount(level: AlgorithmLevel): number {
  return level.solution.length;
}

export function checkAlgorithm(level: AlgorithmLevel, placed: string[]): CheckResult {
  const byId = new Map(level.blocks.map((b) => [b.id, b]));
  const slots: SlotState[] = placed.map(() => 'ok');
  let issue: CheckResult['issue'];

  // 1. Distratores
  placed.forEach((id, i) => {
    const block = byId.get(id);
    if (block?.distractor) {
      slots[i] = 'wrong';
      issue ??= { blockId: id, message: block.hint };
    }
  });

  if (level.rules) {
    // 2a. Dependências: cada regra violada marca o bloco que veio cedo demais.
    const pos = new Map(placed.map((id, i) => [id, i]));
    for (const rule of level.rules) {
      const a = pos.get(rule.before);
      const b = pos.get(rule.after);
      if (a === undefined || b === undefined) continue;
      if (a > b) {
        slots[b] = 'wrong';
        slots[a] = 'wrong';
        issue ??= { blockId: rule.after, message: rule.why };
      }
    }
  } else {
    // 2b. Ordem estrita.
    placed.forEach((id, i) => {
      if (id !== level.solution[i]) {
        slots[i] = 'wrong';
        issue ??= { blockId: id, message: byId.get(id)?.hint ?? 'Revise a posição deste passo.' };
      }
    });
  }

  const complete = placed.length === level.solution.length;
  const correct = complete && slots.every((s) => s === 'ok');
  if (!complete && !issue) {
    issue = { blockId: '', message: `Faltam ${level.solution.length - placed.length} passos.` };
  }
  return { correct, slots, issue };
}

/** Embaralha de forma determinística (semente) para testes e para não repetir a ordem da solução. */
export function shuffleBlocks<T extends { id: string }>(items: T[], seed: number): T[] {
  const out = [...items];
  let s = seed || 1;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  // Garante que a ordem inicial nunca seja a própria resposta.
  if (out.every((b, i) => b.id === items[i]?.id) && out.length > 1) {
    [out[0], out[1]] = [out[1], out[0]];
  }
  return out;
}
