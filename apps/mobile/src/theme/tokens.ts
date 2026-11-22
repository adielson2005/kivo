/**
 * Kivo Lab — Design Tokens
 *
 * Fonte única de cores, tipografia, espaçamento, raios e movimento do app.
 * Telas e componentes NUNCA devem usar valores soltos: sempre um token.
 * Documentação: docs/design-system.md
 */

// ── Paleta bruta ──────────────────────────────────────────────────
export const palette = {
  navy950: '#060C22',
  navy900: '#0B1533',
  navy800: '#13214A',
  navy700: '#1E3063',
  navy600: '#2C4382',

  blue600: '#2457E6',
  blue500: '#2F6BFF',
  blue400: '#7FA2FF',
  blue100: '#E4ECFF',

  ivory50: '#FBF9F4',
  ivory100: '#F7F4EC',
  ivory200: '#EFEADF',
  ivory300: '#E3DDD0',
  ivory400: '#CFC7B6',

  orange600: '#F06A22',
  orange500: '#FF7A2F',
  orange400: '#FF9457',
  orange100: '#FFE9DC',

  teal700: '#0B7A6C',
  teal500: '#19B39E',
  teal400: '#3DD2BC',
  teal100: '#D7F4EE',

  graphite900: '#1A1F2C',
  graphite700: '#3A4152',
  graphite500: '#5A6273',
  graphite400: '#7C8396',

  red600: '#C9353B',
  red400: '#FF8A8E',
  red100: '#FCE3E2',

  amber700: '#9A6410',
  amber400: '#F5C35B',
  amber100: '#FCF0D4',

  gray50: '#F8F9FB',
  gray100: '#F3F4F7',
  gray150: '#E8EAEF',
  gray200: '#E3E6EC',
  gray300: '#D3D7DF',

  white: '#FFFFFF',
} as const;

// ── Cores semânticas ──────────────────────────────────────────────
export type ColorScheme = 'light' | 'dark';

/**
 * Claro: branco de verdade, com cinzas neutros e levemente frios (combinam com o azul-marinho
 * da marca). A separação vem das bordas finas e de sombras curtas, não de um fundo colorido.
 */
const light = {
  bg: palette.white,
  surface: palette.white,
  surfaceMuted: palette.gray100,
  surfacePressed: palette.gray200,
  hero: palette.navy900,
  heroRaised: palette.navy800,
  onHero: '#F8F9FC',
  onHeroMuted: '#AEB6CC',
  border: palette.gray150,
  borderStrong: palette.gray300,
  text: palette.graphite900,
  textMuted: palette.graphite500,
  textSubtle: palette.graphite400,
  textInverse: palette.white,
  primary: palette.blue600,
  primarySoft: palette.blue100,
  onPrimary: palette.white,
  accent: palette.orange500,
  accentPressed: palette.orange600,
  accentSoft: palette.orange100,
  onAccent: palette.navy900,
  brandInk: palette.navy900,
  success: palette.teal700,
  successFill: palette.teal500,
  successSoft: palette.teal100,
  danger: palette.red600,
  dangerSoft: palette.red100,
  warning: palette.amber700,
  warningSoft: palette.amber100,
  track: palette.gray150,
  scrim: 'rgba(6, 12, 34, 0.48)',
  tabBar: palette.white,
  /** Fundo levíssimo para passar o mouse e destacar áreas sem criar um "cartão". */
  bgSubtle: palette.gray50,
  focus: palette.blue500,
  codeBg: palette.navy900,
  codeText: '#E6E9F2',
  codeLineNo: '#5D6A8F',
  codeKeyword: '#FF9457',
  codeString: '#3DD2BC',
  codeNumber: '#F5C35B',
  codeComment: '#7C88AD',
  codeFn: '#7FA2FF',
  codeLineHighlight: 'rgba(127, 162, 255, 0.14)',
  codeLineError: 'rgba(255, 138, 142, 0.18)',
  codeLineOk: 'rgba(61, 210, 188, 0.16)',
};

export type ThemeColors = { [K in keyof typeof light]: string };

/**
 * Tema claro anterior (marfim). Fica só no login, que ainda usa esse visual.
 */
export const warmLight: ThemeColors = {
  bg: palette.ivory100,
  surface: palette.white,
  surfaceMuted: palette.ivory200,
  surfacePressed: palette.ivory300,
  hero: palette.navy900,
  heroRaised: palette.navy800,
  onHero: palette.ivory100,
  onHeroMuted: '#AEB6CC',
  border: palette.ivory300,
  borderStrong: palette.ivory400,
  text: palette.graphite900,
  textMuted: palette.graphite500,
  textSubtle: palette.graphite400,
  textInverse: palette.ivory100,
  primary: palette.blue600,
  primarySoft: palette.blue100,
  onPrimary: palette.white,
  accent: palette.orange500,
  accentPressed: palette.orange600,
  accentSoft: palette.orange100,
  onAccent: palette.navy900,
  brandInk: palette.navy900,
  success: palette.teal700,
  successFill: palette.teal500,
  successSoft: palette.teal100,
  danger: palette.red600,
  dangerSoft: palette.red100,
  warning: palette.amber700,
  warningSoft: palette.amber100,
  track: palette.ivory300,
  scrim: 'rgba(6, 12, 34, 0.48)',
  tabBar: palette.white,
  bgSubtle: palette.ivory50,
  focus: palette.blue500,
  codeBg: palette.navy900,
  codeText: '#E6E9F2',
  codeLineNo: '#5D6A8F',
  codeKeyword: '#FF9457',
  codeString: '#3DD2BC',
  codeNumber: '#F5C35B',
  codeComment: '#7C88AD',
  codeFn: '#7FA2FF',
  codeLineHighlight: 'rgba(127, 162, 255, 0.14)',
  codeLineError: 'rgba(255, 138, 142, 0.18)',
  codeLineOk: 'rgba(61, 210, 188, 0.16)',
};

/**
 * Modo escuro no estilo do Instagram: preto puro, cinzas neutros (sem azulado), texto quase
 * branco, divisórias discretas e o azul #0095F6 nos links. O laranja da marca fica nas ações
 * principais.
 */
const dark: ThemeColors = {
  bg: '#000000',
  surface: '#121212',
  surfaceMuted: '#262626',
  surfacePressed: '#363636',
  hero: '#1A1A1A',
  heroRaised: '#262626',
  onHero: '#F5F5F5',
  onHeroMuted: '#A8A8A8',
  border: '#262626',
  borderStrong: '#363636',
  text: '#F5F5F5',
  textMuted: '#A8A8A8',
  textSubtle: '#737373',
  textInverse: '#000000',
  primary: '#0095F6',
  primarySoft: '#0A2236',
  onPrimary: '#FFFFFF',
  accent: palette.orange500,
  accentPressed: palette.orange400,
  accentSoft: '#262626',
  onAccent: '#000000',
  brandInk: '#F5F5F5',
  success: '#58C322',
  successFill: '#58C322',
  successSoft: '#14250D',
  danger: '#ED4956',
  dangerSoft: '#3A1418',
  warning: palette.amber400,
  warningSoft: '#2E2410',
  track: '#262626',
  scrim: 'rgba(0, 0, 0, 0.72)',
  tabBar: '#000000',
  bgSubtle: '#121212',
  focus: '#0095F6',
  codeBg: '#121212',
  codeText: '#E6E6E6',
  codeLineNo: '#5E5E5E',
  codeKeyword: '#FF9457',
  codeString: '#3DD2BC',
  codeNumber: '#F5C35B',
  codeComment: '#8A8A8A',
  codeFn: '#7FA2FF',
  codeLineHighlight: 'rgba(255, 255, 255, 0.08)',
  codeLineError: 'rgba(237, 73, 86, 0.2)',
  codeLineOk: 'rgba(88, 195, 34, 0.18)',
};

export const colors: Record<ColorScheme, ThemeColors> = { light, dark };

// ── Elevação ──────────────────────────────────────────────────────
/**
 * Sombras curtas e frias, em duas camadas (contato + ambiente), como em apps de produto
 * maduros: dão profundidade sem "brilho". No escuro, a profundidade vem das superfícies e das
 * bordas — as sombras somem.
 */
export type Elevation = {
  /** Cartões e grupos de lista. */
  card: string | undefined;
  /** Controles sobre o fundo (campos, botões claros, aba ativa). */
  control: string | undefined;
  /** Painéis que flutuam (cartão de login, folhas, menus). */
  raised: string | undefined;
  /** Botão principal (laranja). */
  accent: string | undefined;
};

export const elevation: Record<ColorScheme, Elevation> = {
  light: {
    card: '0px 1px 2px rgba(11, 21, 51, 0.04), 0px 2px 8px -2px rgba(11, 21, 51, 0.06)',
    control: '0px 1px 2px rgba(11, 21, 51, 0.06)',
    raised: '0px 2px 6px rgba(11, 21, 51, 0.04), 0px 24px 48px -16px rgba(11, 21, 51, 0.16)',
    accent: '0px 1px 2px rgba(154, 58, 11, 0.18), 0px 6px 16px -6px rgba(240, 106, 34, 0.45)',
  },
  dark: { card: undefined, control: undefined, raised: '0px 24px 48px -16px rgba(0, 0, 0, 0.7)', accent: undefined },
};

// ── Cores de categoria (áreas e jogos) ────────────────────────────
// Usadas com moderação: etiquetas, ilustrações e marcadores.
export type CategoryKey =
  | 'logic'
  | 'dev'
  | 'security'
  | 'ai'
  | 'data'
  | 'infra'
  | 'design'
  | 'career';

type CategoryTone = { fg: string; soft: string; ink: string };

/**
 * Tom da interface (etiquetas, ícones, cartões, barras): um só, neutro, em toda categoria.
 * Interface sóbria, de produto — sem um arco-íris de categorias. As cores por categoria
 * (`categoryColors`) ficam só nas ilustrações (GameArt, cenas), que são conteúdo.
 */
export const uiTone: Record<ColorScheme, CategoryTone> = {
  light: { fg: palette.navy900, soft: palette.gray100, ink: palette.graphite900 },
  dark: { fg: '#F5F5F5', soft: '#262626', ink: '#F5F5F5' },
};

export const categoryColors: Record<ColorScheme, Record<CategoryKey, CategoryTone>> = {
  light: {
    logic: { fg: '#E0A800', soft: '#FFF3C9', ink: '#6B4F00' },
    dev: { fg: palette.blue500, soft: palette.blue100, ink: '#1B3FA8' },
    security: { fg: '#F0506E', soft: '#FFE1E7', ink: '#A0213C' },
    ai: { fg: '#7B61FF', soft: '#ECE8FF', ink: '#4630B8' },
    data: { fg: '#2FA866', soft: '#DDF5E7', ink: '#17663B' },
    infra: { fg: '#1BA3C6', soft: '#D9F2F8', ink: '#0D5F75' },
    design: { fg: '#E2559B', soft: '#FCE1EE', ink: '#8E2860' },
    career: { fg: palette.orange500, soft: palette.orange100, ink: '#9A3A0B' },
  },
  dark: {
    logic: { fg: '#F5C842', soft: '#352B0E', ink: '#F8DB85' },
    dev: { fg: palette.blue400, soft: '#16244F', ink: '#B5C9FF' },
    security: { fg: '#FF7A93', soft: '#3A1622', ink: '#FFB8C6' },
    ai: { fg: '#A28FFF', soft: '#231B4D', ink: '#CFC5FF' },
    data: { fg: '#5BD08E', soft: '#0F3322', ink: '#A6E9C3' },
    infra: { fg: '#4CC6E4', soft: '#0D2E3A', ink: '#A3E3F2' },
    design: { fg: '#F27DB6', soft: '#3A1529', ink: '#F9BEDA' },
    career: { fg: palette.orange400, soft: '#3A2216', ink: '#FFC7A6' },
  },
};

// ── Espaçamento (base 4) ──────────────────────────────────────────
export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 56,
} as const;

/** Margem lateral padrão das telas. */
export const gutter = space.xl;

// ── Raios ─────────────────────────────────────────────────────────
// Cantos firmes e contidos (como apps de produto grandes). Cápsula (full) só para indicadores pequenos.
export const radius = {
  xs: 6,
  sm: 10,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

// ── Tipografia ────────────────────────────────────────────────────
// Cada peso é uma família própria (requisito do carregamento de fontes no Android).
export const fontFamily = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extrabold: 'Manrope_800ExtraBold',
  mono: 'JetBrainsMono_400Regular',
  monoMedium: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
} as const;

type TypeStyle = {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  letterSpacing?: number;
  textTransform?: 'uppercase';
  fontVariant?: ('no-contextual' | 'no-common-ligatures' | 'tabular-nums')[];
};

/**
 * JetBrains Mono desenha `>=`, `==` e `=>` como símbolos (ligaduras). Para quem
 * aprende a digitar código, cada caractere precisa aparecer como é.
 */
const NO_LIGATURES: TypeStyle['fontVariant'] = ['no-contextual', 'no-common-ligatures'];

export const typography = {
  /** Abertura de telas e marcos (ex.: resultado de uma aula). */
  display: { fontFamily: fontFamily.extrabold, fontSize: 32, lineHeight: 38, letterSpacing: -0.9 },
  /** Título de tela. */
  title: { fontFamily: fontFamily.extrabold, fontSize: 25, lineHeight: 31, letterSpacing: -0.6 },
  /** Título de seção / bloco. */
  heading: { fontFamily: fontFamily.bold, fontSize: 19, lineHeight: 25, letterSpacing: -0.35 },
  subheading: { fontFamily: fontFamily.bold, fontSize: 17, lineHeight: 23, letterSpacing: -0.2 },
  /** Enunciado de questões e desafios. */
  question: { fontFamily: fontFamily.bold, fontSize: 21, lineHeight: 29, letterSpacing: -0.3 },
  body: { fontFamily: fontFamily.medium, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fontFamily.bold, fontSize: 16, lineHeight: 24 },
  callout: { fontFamily: fontFamily.medium, fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: fontFamily.semibold, fontSize: 13, lineHeight: 18 },
  small: { fontFamily: fontFamily.semibold, fontSize: 12, lineHeight: 16 },
  /** Rótulo curto acima de um título ou valor (ex.: "Nível", "Microaula · 4 min"). Texto comum, sem caixa-alta. */
  eyebrow: { fontFamily: fontFamily.semibold, fontSize: 13, lineHeight: 18, letterSpacing: 0.1 },
  button: { fontFamily: fontFamily.bold, fontSize: 16, lineHeight: 20, letterSpacing: -0.1 },
  /** Indicadores numéricos (XP, nível, sequência). */
  stat: { fontFamily: fontFamily.extrabold, fontSize: 22, lineHeight: 26, letterSpacing: -0.4, fontVariant: ['tabular-nums'] },
  code: { fontFamily: fontFamily.mono, fontSize: 14, lineHeight: 22, fontVariant: NO_LIGATURES },
  codeSmall: { fontFamily: fontFamily.mono, fontSize: 12, lineHeight: 18, fontVariant: NO_LIGATURES },
} satisfies Record<string, TypeStyle>;

export type TypeVariant = keyof typeof typography;

// ── Movimento ─────────────────────────────────────────────────────
export const motion = {
  fast: 140,
  base: 220,
  slow: 360,
  spring: { damping: 18, stiffness: 220, mass: 0.9 },
} as const;

// ── Dimensões ─────────────────────────────────────────────────────
export const size = {
  /** Área mínima de toque (WCAG / Material: 48dp). */
  touch: 48,
  buttonHeight: 52,
  buttonHeightCompact: 44,
  tabBarHeight: 62,
  maxContentWidth: 560,
  /** Telas principais no desktop (duas colunas). */
  maxWideWidth: 1080,
  sidebarWidth: 248,
  icon: 22,
  iconSmall: 18,
} as const;
