import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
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
  accessibilityHint?: string;
  testID?: string;
  style?: ViewStyle;
};

/**
 * Botão Kivo Lab. Cantos firmes (não cápsula), rótulo em negrito,
 * ícone opcional à direita indicando avanço.
 * - primary: ação principal da tela (laranja, texto marinho — contraste 6,9:1)
 * - secondary: ação forte alternativa (marinho)
 * - outline: ação de apoio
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
  accessibilityHint,
  testID,
  style,
}: ButtonProps) {
  const { c, scheme } = useTheme();

  const palette = {
    primary: { bg: c.accent, pressed: c.accentPressed, fg: c.onAccent, border: 'transparent' },
    secondary: {
      bg: scheme === 'dark' ? c.surfaceMuted : c.hero,
      pressed: scheme === 'dark' ? c.surfacePressed : c.heroRaised,
      fg: scheme === 'dark' ? c.text : c.onHero,
      border: scheme === 'dark' ? c.borderStrong : 'transparent',
    },
    outline: { bg: 'transparent', pressed: c.surfaceMuted, fg: c.text, border: c.borderStrong },
    quiet: { bg: 'transparent', pressed: c.surfaceMuted, fg: c.primary, border: 'transparent' },
  }[variant];

  const inactive = disabled || loading;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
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
          transform: [{ scale: s.pressed ? 0.985 : 1 }],
        },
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
  base: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
