import type { TextStyle } from 'react-native';

import { usePreferences } from '@/store/preferences';
import { type TypeVariant, typography } from '@/theme/tokens';

/**
 * Estilo de leitura de uma variante tipográfica conforme as preferências:
 * texto maior (1, 1,15 ou 1,3×) e leitura facilitada (mais espaço entre
 * letras e linhas — recomendado para dislexia e para quem cansa ao ler).
 */
export function readingStyle(variant: TypeVariant, scale: number, easy: boolean): TextStyle {
  const base: TextStyle & { fontSize: number; lineHeight: number } = typography[variant];
  const fontSize = Math.round(base.fontSize * scale);
  return {
    fontSize,
    lineHeight: Math.round(base.lineHeight * scale * (easy ? 1.2 : 1)),
    letterSpacing: easy ? Math.max(0.5, base.letterSpacing ?? 0) : base.letterSpacing,
  };
}

/** Atalho para as telas de estudo: `read('body')` devolve o estilo já ajustado. */
export function useReading() {
  const scale = usePreferences((s) => s.readingScale);
  const easy = usePreferences((s) => s.easyReading);
  return {
    scale,
    easy,
    read: (variant: TypeVariant) => readingStyle(variant, scale, easy),
    /** Texto corrido das aulas: um pouco maior que o corpo padrão (17/27). */
    prose: (): TextStyle => ({
      fontSize: Math.round(17 * scale),
      lineHeight: Math.round(27 * scale * (easy ? 1.2 : 1)),
      letterSpacing: easy ? 0.5 : 0,
    }),
  };
}
