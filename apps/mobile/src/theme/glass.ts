import { Platform, type ViewStyle } from 'react-native';

import { useTheme } from './ThemeProvider';

/**
 * Vidro branco (tema claro): superfícies brancas quase opacas — combinam com o fundo branco.
 * O efeito vem do brilho na borda de cima (sombra interna branca), de um degradê bem leve
 * (só na web) e de sombras curtas e frias; não da transparência.
 * No escuro, `useGlass()` devolve `null` e cada componente mantém o visual de sempre.
 */

const web = Platform.OS === 'web';

/** Degradê de cima para baixo (só na web; no celular fica a cor sólida). */
export function sheen(from: string, to: string): ViewStyle | null {
  return web ? ({ backgroundImage: `linear-gradient(180deg, ${from} 0%, ${to} 100%)` } as ViewStyle) : null;
}

const EDGE = 'rgba(15, 23, 42, 0.08)';
const HIGHLIGHT = 'inset 0px 1px 0px rgba(255, 255, 255, 1)';

export const glass = {
  /** Painéis e controles: campos, botão do Google, balão. */
  panel: {
    backgroundColor: '#FFFFFF',
    borderColor: EDGE,
    boxShadow: `${HIGHLIGHT}, 0px 1px 2px rgba(15, 23, 42, 0.04), 0px 6px 18px -8px rgba(15, 23, 42, 0.12)`,
    ...sheen('#FFFFFF', '#F8F9FB'),
  } as ViewStyle,
  /** O mesmo painel sob o dedo/mouse: um pouco mais fundo. */
  panelPressed: {
    backgroundColor: '#F5F6F8',
    borderColor: EDGE,
    boxShadow: 'inset 0px 1px 2px rgba(15, 23, 42, 0.06)',
    ...sheen('#F7F8FA', '#EFF1F4'),
  } as ViewStyle,
  /** Painel que flutua (o cartão do login no computador). */
  raised: {
    backgroundColor: '#FFFFFF',
    borderColor: EDGE,
    boxShadow: `${HIGHLIGHT}, 0px 2px 6px rgba(15, 23, 42, 0.04), 0px 28px 56px -20px rgba(15, 23, 42, 0.18)`,
    ...sheen('#FFFFFF', '#FAFBFC'),
  } as ViewStyle,
  /** Trilho de um seletor: um vidro cinza-claro, levemente afundado. */
  track: {
    backgroundColor: '#F1F3F6',
    boxShadow: 'inset 0px 1px 2px rgba(15, 23, 42, 0.07)',
    ...sheen('#EEF0F4', '#F4F5F8'),
  } as ViewStyle,
  /** A pílula escolhida sobre o trilho: uma lente branca com brilho em cima. */
  lens: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(15, 23, 42, 0.06)',
    boxShadow: `${HIGHLIGHT}, inset 0px -1px 0px rgba(15, 23, 42, 0.03), 0px 1px 2px rgba(15, 23, 42, 0.06), 0px 4px 12px -4px rgba(15, 23, 42, 0.14)`,
    ...sheen('#FFFFFF', '#F4F5F8'),
  } as ViewStyle,
  /**
   * Vidro transparente, como os botões do iPhone: deixa ver o fundo, com um leve tom frio,
   * borda fina e o reflexo (brilho) na metade de cima. Ao passar o dedo/mouse vira `clearActive`.
   */
  clear: {
    backgroundColor: 'rgba(15, 23, 42, 0.035)',
    borderColor: 'rgba(15, 23, 42, 0.08)',
    boxShadow: 'inset 0px 1px 0px rgba(255, 255, 255, 0.9), inset 0px -1px 0px rgba(15, 23, 42, 0.03)',
    ...(web
      ? ({
          backdropFilter: 'blur(16px) saturate(180%)',
          backgroundImage: 'linear-gradient(180deg, rgba(255, 255, 255, 0.7) 0%, rgba(255, 255, 255, 0.15) 50%, rgba(255, 255, 255, 0) 100%)',
        } as ViewStyle)
      : null),
  } as ViewStyle,
  /** O vidro transparente sob o dedo/mouse: fica branco e sobe um pouco. */
  clearActive: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(15, 23, 42, 0.08)',
    boxShadow: `${HIGHLIGHT}, 0px 1px 2px rgba(15, 23, 42, 0.05), 0px 6px 16px -6px rgba(15, 23, 42, 0.16)`,
    ...(web ? ({ backgroundImage: 'none' } as ViewStyle) : null),
  } as ViewStyle,
  /** Campo de texto: branco puro, borda nítida e sombra curta (sem degradê). */
  field: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(15, 23, 42, 0.11)',
    boxShadow: '0px 1px 2px rgba(15, 23, 42, 0.05), 0px 4px 12px -6px rgba(15, 23, 42, 0.10)',
  } as ViewStyle,
  /**
   * Botão branco (ex.: "Continuar com o Google"): branco puro com reflexo em cima e contorno
   * fino. O contorno é uma sombra (não uma borda), para não ocupar espaço.
   */
  whiteButton: {
    backgroundColor: '#FFFFFF',
    borderColor: 'transparent',
    boxShadow: `${HIGHLIGHT}, 0px 0px 0px 1px rgba(15, 23, 42, 0.09), 0px 1px 2px rgba(15, 23, 42, 0.05), 0px 4px 12px -6px rgba(15, 23, 42, 0.10)`,
    ...(web ? ({ backgroundImage: 'none' } as ViewStyle) : null),
  } as ViewStyle,
  /** O botão branco sob o dedo/mouse: sobe um pouco. */
  whiteButtonActive: {
    backgroundColor: '#FFFFFF',
    borderColor: 'transparent',
    boxShadow: `${HIGHLIGHT}, 0px 0px 0px 1px rgba(15, 23, 42, 0.11), 0px 2px 4px rgba(15, 23, 42, 0.06), 0px 10px 22px -8px rgba(15, 23, 42, 0.18)`,
    ...(web ? ({ backgroundImage: 'none' } as ViewStyle) : null),
  } as ViewStyle,
  /** Trilho de um seletor quase branco, com contorno que não ocupa espaço (a pílula fica centrada). */
  whiteTrack: {
    backgroundColor: '#F7F8FA',
    boxShadow: 'inset 0px 0px 0px 1px rgba(15, 23, 42, 0.07), inset 0px 1px 2px rgba(15, 23, 42, 0.04)',
  } as ViewStyle,
  /** A pílula escolhida: branco puro, contorno e sombra iguais dos dois lados. */
  whiteThumb: {
    backgroundColor: '#FFFFFF',
    borderWidth: 0,
    boxShadow: `${HIGHLIGHT}, 0px 0px 0px 1px rgba(15, 23, 42, 0.07), 0px 2px 6px -1px rgba(15, 23, 42, 0.12)`,
  } as ViewStyle,
  /** Brilho de vidro para o botão laranja (somado à sombra dele). */
  accentGloss: 'inset 0px 1px 0px rgba(255, 255, 255, 0.38), inset 0px -2px 0px rgba(154, 58, 11, 0.12)',
} as const;

export type Glass = typeof glass;

/** O vidro branco no tema claro; `null` no escuro. */
export function useGlass(): Glass | null {
  const { scheme } = useTheme();
  return scheme === 'dark' ? null : glass;
}
