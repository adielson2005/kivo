/**
 * Sorteio: cada partida e cada vez que se escolhe uma matéria saem diferentes.
 *
 * - A ordem dos desafios de cada fase é sorteada, e nunca começa pelo mesmo desafio da vez
 *   anterior (quando há mais de um).
 * - As alternativas de cada pergunta mudam de lugar a cada vez.
 * - A prática de uma matéria sorteia perguntas de todas as aulas dela.
 *
 * Nos testes o sorteio fica desligado (a ordem do conteúdo), para os testes de tela acharem
 * sempre o mesmo desafio; `setRandomForTests(seeded(n))` liga um sorteio previsível.
 */
type Rand = () => number;

let rand: Rand | null = Math.random;
/** Por onde cada lista começou da última vez (fase, matéria). */
const lastFirst = new Map<string, number>();

/** Cópia da lista em ordem sorteada (Fisher–Yates). */
export function shuffled<T>(list: readonly T[]): T[] {
  const out = [...list];
  if (!rand) return out;
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Os índices 0..n-1 sorteados, sem começar pelo mesmo índice da última vez com esta `key`. */
export function freshOrder(key: string, n: number): number[] {
  let order = shuffled(Array.from({ length: n }, (_, i) => i));
  if (rand && n > 1 && order[0] === lastFirst.get(key)) order = [...order.slice(1), order[0]];
  if (n > 0) lastFirst.set(key, order[0]);
  return order;
}

/** `n` itens sorteados da lista, sem repetir (todos, se a lista for menor). */
export function sample<T>(key: string, list: readonly T[], n: number): T[] {
  return freshOrder(key, list.length)
    .slice(0, n)
    .map((i) => list[i]);
}

/** A pergunta com as alternativas em outra ordem (a certa continua pelo `id`). */
export function withShuffledOptions<T extends { options: readonly unknown[] }>(item: T): T {
  return { ...item, options: shuffled(item.options) };
}

/** Sorteio previsível (mulberry32), para testes e para repetir um bug. */
export function seeded(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Só nos testes: `null` desliga o sorteio (ordem do conteúdo). */
export function setRandomForTests(source: Rand | null) {
  rand = source;
  lastFirst.clear();
}
