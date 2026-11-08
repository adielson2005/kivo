import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { type ThemeColors, type TypeVariant, typography } from '@/theme/tokens';

export type TextProps = RNTextProps & {
  variant?: TypeVariant;
  /** Token de cor do tema ou uma cor literal (ex.: cor de categoria). */
  color?: keyof ThemeColors | (string & {});
  align?: 'left' | 'center' | 'right';
};

// Títulos grandes crescem menos com a escala de fonte do sistema para não quebrar o layout.
const LARGE: TypeVariant[] = ['display', 'title', 'stat'];

export function Text({ variant = 'body', color = 'text', align, style, ...rest }: TextProps) {
  const { c } = useTheme();
  const resolved = color in c ? c[color as keyof ThemeColors] : color;
  return (
    <RNText
      maxFontSizeMultiplier={LARGE.includes(variant) ? 1.35 : 1.8}
      style={[typography[variant], { color: resolved }, align ? { textAlign: align } : null, style]}
      {...rest}
    />
  );
}
