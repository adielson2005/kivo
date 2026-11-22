import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import type { Glass } from '@/theme/glass';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, size, space } from '@/theme/tokens';

import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'quiet';

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  compact?: boolean;
  icon?: LucideIcon;
  leadingIcon?: LucideIcon;
  disabled?: boolean;
  loading?: boolean;
  /** Ocupa a largura disponível (padrão: true). */
  block?: boolean;
  /** Nome lido pelo leitor de tela, quando o rótulo visível é curto demais (padrão: o rótulo). */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  style?: ViewStyle;
  /**
   * Vidro do iPhone (botões claros: outline e quiet): transparente, fica branco sob o dedo/mouse.
   * Passe `useGlass()` — no escuro ele é `null` e o botão fica como sempre.
   */
  glass?: Glass | null;
};

/**
 * Botão Kivo Lab. Cantos firmes (não cápsula), rótulo em negrito, sombra curta de contato
 * (só no claro) e ícone opcional à direita indicando avanço.
 * - primary: ação principal da tela (laranja, texto marinho — contraste 6,9:1)
 * - secondary: ação forte alternativa (marinho)
 * - outline: ação de apoio (botão claro, com borda fina)
 * - quiet: ação textual de baixa ênfase
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  compact = false,
  icon: Icon,
  leadingIcon: Leading,
  disabled = false,
  loading = false,
  block = true,
  accessibilityLabel,
  accessibilityHint,
  testID,
  style,
  glass,
}: ButtonProps) {
  const { c, e, scheme } = useTheme();

  const palette = {
    primary: { bg: c.accent, pressed: c.accentPressed, fg: c.onAccent, border: 'transparent', shadow: e.accent },
    secondary: {
      bg: scheme === 'dark' ? c.surfaceMuted : c.hero,
      pressed: scheme === 'dark' ? c.surfacePressed : c.heroRaised,
      fg: scheme === 'dark' ? c.text : c.onHero,
      border: scheme === 'dark' ? c.borderStrong : 'transparent',
      shadow: e.control,
    },
    // Botão claro ("branco"): superfície, borda fina e uma sombra de contato.
    outline: { bg: c.surface, pressed: c.surfaceMuted, fg: c.text, border: c.borderStrong, shadow: e.control },
    quiet: { bg: 'transparent', pressed: c.surfaceMuted, fg: c.primary, border: 'transparent', shadow: undefined },
  }[variant];

  const inactive = disabled || loading;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={() => {
        if (variant === 'primary') haptic.tap();
        onPress?.();
      }}
      style={(s) => [
        styles.base,
        {
          height: compact ? size.buttonHeightCompact : size.buttonHeight,
          paddingHorizontal: compact ? space.lg : space.xl,
          backgroundColor: s.pressed || isHovered(s) ? palette.pressed : palette.bg,
          borderColor: palette.border,
          alignSelf: block ? 'stretch' : 'flex-start',
          opacity: inactive ? 0.45 : 1,
          boxShadow: inactive || s.pressed ? undefined : palette.shadow,
          transform: [{ scale: s.pressed ? 0.98 : 1 }],
        },
        glass && !inactive && (variant === 'outline' || variant === 'quiet')
          ? s.pressed || isHovered(s)
            ? [glass.clearActive, styles.glassEdge]
            : variant === 'outline'
              ? [glass.clear, styles.glassEdge]
              : null
          : null,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <View style={styles.row}>
          {Leading ? <Leading size={18} color={palette.fg} strokeWidth={2.4} /> : null}
          <Text variant="button" color={palette.fg} numberOfLines={1}>
            {label}
          </Text>
          {Icon ? <Icon size={18} color={palette.fg} strokeWidth={2.4} /> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  glassEdge: { borderWidth: StyleSheet.hairlineWidth },
  base: {
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
