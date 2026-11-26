import type { BaseLevel } from './level';

/** As peças de uma tela, cada uma com a etiqueta HTML que a cria. */
export const UI_BLOCKS = ['header', 'nav', 'title', 'text', 'image', 'list', 'input', 'button', 'link', 'footer'] as const;
export type UiBlock = (typeof UI_BLOCKS)[number];

export const blockInfo: Record<UiBlock, { name: string; tag: string }> = {
  header: { name: 'Cabeçalho', tag: '<header>' },
  nav: { name: 'Menu', tag: '<nav>' },
  title: { name: 'Título', tag: '<h1>' },
  text: { name: 'Texto', tag: '<p>' },
  image: { name: 'Imagem', tag: '<img>' },
  list: { name: 'Lista', tag: '<ul>' },
  input: { name: 'Campo', tag: '<input>' },
  button: { name: 'Botão', tag: '<button>' },
  link: { name: 'Link', tag: '<a>' },
  footer: { name: 'Rodapé', tag: '<footer>' },
};

export const MIN_UI_BLOCKS = 2;
export const MAX_UI_BLOCKS = 8;
export const MAX_UI_EXTRA = 4;

export type UiScreen = {
  id: string;
  /** O pedido, como um cliente falaria. */
  brief: string;
  /** As peças da tela, de cima para baixo. */
  target: UiBlock[];
  /** Peças a mais na caixa, que não entram na tela. */
  extra: UiBlock[];
  /** Mostra o rascunho da tela pronta. `false` = monte só pelo pedido. */
  sketch?: boolean;
  hint: string;
  explanation: string;
};

export type UiLevel = BaseLevel & { screens: UiScreen[] };

/** As peças da caixa, misturadas sempre do mesmo jeito para cada tela. */
export function pieces(screen: Pick<UiScreen, 'id' | 'target' | 'extra'>): UiBlock[] {
  const all = [...screen.target, ...screen.extra];
  let seed = [...screen.id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  for (let i = all.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const j = seed % (i + 1);
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}

export const sameLayout = (a: readonly UiBlock[], b: readonly UiBlock[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** A primeira posição (0, 1, …) em que a tela montada fica diferente do pedido; -1 = igual. */
export function firstDiff(built: readonly UiBlock[], target: readonly UiBlock[]): number {
  const n = Math.max(built.length, target.length);
  for (let i = 0; i < n; i++) if (built[i] !== target[i]) return i;
  return -1;
}
