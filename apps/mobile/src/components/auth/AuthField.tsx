import { CircleAlert, type LucideIcon } from 'lucide-react-native';
import { type ReactNode, type Ref, useState } from 'react';
import { Platform, StyleSheet, TextInput, type TextInputInstance, type TextInputProps, type TextStyle, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, size, space, typography } from '@/theme/tokens';

type Props = TextInputProps & {
  label: string;
  icon: LucideIcon;
  error?: string | null;
  /** Ação à direita do campo (ex.: mostrar senha). */
  trailing?: ReactNode;
  inputRef?: Ref<TextInputInstance>;
};

/**
 * Campo dos formulários de conta: rótulo sempre visível (nunca só placeholder),
 * ícone, borda que acende no foco e erro com ícone + texto (nunca só cor).
 */
export function AuthField({ label, icon: Icon, error, trailing, inputRef, onFocus, onBlur, style, ...props }: Props) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  const border = error ? c.danger : focused ? c.focus : c.border;
  return (
    <View style={styles.field}>
      <Text variant="caption" color={error ? 'danger' : 'textMuted'}>
        {label}
      </Text>
      <View style={[styles.box, { backgroundColor: c.surface, borderColor: border }]}>
        {/* Anel suave em volta da caixa: foco (azul) ou erro (vermelho). */}
        {focused || error ? (
          <View
            pointerEvents="none"
            style={[styles.ring, { borderColor: error ? 'rgba(201, 53, 59, 0.18)' : 'rgba(47, 107, 255, 0.2)' }]}
          />
        ) : null}
        <Icon size={20} color={error ? c.danger : focused ? c.primary : c.textSubtle} />
        <TextInput
          ref={inputRef}
          accessibilityLabel={label}
          accessibilityHint={error ?? undefined}
          placeholderTextColor={c.textSubtle}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[typography.body, styles.input, noWebOutline, { color: c.text }, style]}
          {...props}
        />
        {trailing}
      </View>
      {error ? (
        <View style={styles.error} accessibilityLiveRegion="polite">
          <CircleAlert size={14} color={c.danger} />
          <Text variant="small" color="danger" style={styles.flex}>
            {error}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Na web, o anel de foco do navegador duplicaria a borda de foco da caixa (que já indica o foco). */
const noWebOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  field: { gap: space.xs + 2 },
  box: {
    minHeight: size.touch + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingLeft: space.lg,
    paddingRight: space.xs,
  },
  input: { flex: 1, minHeight: size.touch, paddingVertical: space.sm },
  ring: { position: 'absolute', left: -5, right: -5, top: -5, bottom: -5, borderRadius: radius.md + 5, borderWidth: 4 },
  error: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
