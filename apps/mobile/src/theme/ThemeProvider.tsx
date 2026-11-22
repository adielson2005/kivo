import { createContext, type ReactNode, use, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { ReducedMotionConfig, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

import { usePreferences } from '@/store/preferences';

import {
  type CategoryKey,
  categoryColors,
  type ColorScheme,
  colors,
  type Elevation,
  elevation,
  type ThemeColors,
  uiTone,
  warmLight,
} from './tokens';

export type Theme = {
  scheme: ColorScheme;
  c: ThemeColors;
  /** Sombras do tema (boxShadow). No escuro, só nos painéis que flutuam. */
  e: Elevation;
  /** Cores por categoria: só para ilustrações. */
  cat: (typeof categoryColors)[ColorScheme];
  /** true quando o sistema OU o usuário pediram menos movimento. */
  reduceMotion: boolean;
  /** Tom da interface para a categoria. Hoje é o mesmo, neutro, para todas (ver `uiTone`). */
  tone: (key: CategoryKey) => (typeof uiTone)[ColorScheme];
};

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const preference = usePreferences((s) => s.theme);
  const userReduce = usePreferences((s) => s.reduceMotion);
  const systemReduce = useReducedMotion();

  const scheme: ColorScheme =
    preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  const reduceMotion = userReduce || systemReduce;

  const value = useMemo<Theme>(
    () => ({
      scheme,
      c: colors[scheme],
      e: elevation[scheme],
      cat: categoryColors[scheme],
      reduceMotion,
      tone: () => uiTone[scheme],
    }),
    [scheme, reduceMotion],
  );

  return (
    <ThemeContext value={value}>
      {/* Sem o componente, o Reanimated já segue o sistema; ele só entra para forçar menos movimento. */}
      {userReduce ? <ReducedMotionConfig mode={ReduceMotion.Always} /> : null}
      {children}
    </ThemeContext>
  );
}

/**
 * Mantém o visual marfim anterior no claro (só o login usa, por enquanto). No escuro, nada muda.
 */
export function WarmTheme({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const value = useMemo<Theme>(() => (theme.scheme === 'light' ? { ...theme, c: warmLight } : theme), [theme]);
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): Theme {
  const theme = use(ThemeContext);
  if (!theme) throw new Error('useTheme precisa estar dentro de <ThemeProvider>.');
  return theme;
}
