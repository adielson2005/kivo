import { createContext, type ReactNode, use, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { ReducedMotionConfig, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

import { usePreferences } from '@/store/preferences';

import {
  type CategoryKey,
  categoryColors,
  type ColorScheme,
  colors,
  type ThemeColors,
} from './tokens';

export type Theme = {
  scheme: ColorScheme;
  c: ThemeColors;
  cat: (typeof categoryColors)[ColorScheme];
  /** true quando o sistema OU o usuário pediram menos movimento. */
  reduceMotion: boolean;
  tone: (key: CategoryKey) => (typeof categoryColors)[ColorScheme][CategoryKey];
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
      cat: categoryColors[scheme],
      reduceMotion,
      tone: (key) => categoryColors[scheme][key],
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

export function useTheme(): Theme {
  const theme = use(ThemeContext);
  if (!theme) throw new Error('useTheme precisa estar dentro de <ThemeProvider>.');
  return theme;
}
