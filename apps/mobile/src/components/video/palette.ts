/**
 * As cores do "estúdio" das videoaulas. O vídeo é sempre escuro, como uma tela de cinema, em
 * qualquer tema do app; as cores vivas ficam para as legendas e os quadros animados.
 */
export const STUDIO = {
  bg: '#0B1533',
  bgDeep: '#060C22',
  panel: '#13214A',
  panelSoft: 'rgba(255,255,255,0.06)',
  line: 'rgba(255,255,255,0.14)',
  ink: '#F8F9FC',
  muted: '#AEB6CC',
  dim: 'rgba(248,249,252,0.55)',
  yellow: '#FFD23F',
  cyan: '#3DD2F5',
  pink: '#FF5FA2',
  green: '#3DDC97',
  orange: '#FF7A2F',
  violet: '#9B7BFF',
  red: '#FF6B6B',
};

/** Sequência de cores vivas (itens de lista, etapas, confete). */
export const VIVID = [STUDIO.orange, STUDIO.cyan, STUDIO.yellow, STUDIO.pink, STUDIO.green, STUDIO.violet];

/** A cor de cada matéria no fundo do vídeo. */
export const SUBJECT_COLORS: Record<string, [string, string]> = {
  python: ['#2F6BFF', '#FFD23F'],
  javascript: ['#FFD23F', '#FF7A2F'],
  typescript: ['#2F6BFF', '#3DD2F5'],
  html: ['#FF7A2F', '#FF5FA2'],
  css: ['#9B7BFF', '#3DD2F5'],
  sql: ['#3DD2F5', '#3DDC97'],
};

export const subjectColors = (subject: string): [string, string] => SUBJECT_COLORS[subject] ?? [STUDIO.orange, STUDIO.cyan];

/** Testes desligam os laços infinitos de animação (ver jest.setup.js). */
export const STATIC_MOTION = (globalThis as { __KIVO_STATIC_MASCOT__?: boolean }).__KIVO_STATIC_MASCOT__ === true;
