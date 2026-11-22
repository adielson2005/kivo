import { Check, CircleAlert, type LucideIcon } from 'lucide-react-native';
import { type ReactNode, type Ref, useState } from 'react';
import { Platform, StyleSheet, TextInput, type TextInputInstance, type TextInputProps, type TextStyle, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { useGlass } from '@/theme/glass';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, size, space, typography } from '@/theme/tokens';

type Props = TextInputProps & {
  label: string;
  icon: LucideIcon;
  error?: string | null;
  /** Preenchido do jeito certo: um "certinho" aparece no campo. */
  valid?: boolean;
  /** Ação à direita do campo (ex.: mostrar senha). */
  trailing?: ReactNode;
  inputRef?: Ref<TextInputInstance>;
};

/**
 * Campo dos formulários de conta: rótulo sempre visível (nunca só placeholder),
 * ícone, borda que acende no foco, "certinho" quando está bom e erro com ícone +
 * texto (nunca só cor).
 */
export function AuthField({ label, icon: Icon, error, valid = false, trailing, inputRef, onFocus, onBlur, style, ...props }: Props) {
  const { c, e, scheme } = useTheme();
  const glassy = useGlass();
  const [focused, setFocused] = useState(false);
  const ok = valid && !error;
  const border = error ? c.danger : focused ? c.focus : c.borderStrong;
  // Anel suave em volta da caixa no foco (azul) ou no erro (vermelho).
  const ring = error
    ? scheme === 'dark' ? 'rgba(237, 73, 86, 0.28)' : 'rgba(201, 53, 59, 0.14)'
    : scheme === 'dark' ? 'rgba(0, 149, 246, 0.3)' : 'rgba(47, 107, 255, 0.16)';
  return (
    <View style={styles.field}>
      <Text variant="caption" color={error ? 'danger' : 'text'}>
        {label}
      </Text>
      <View
        style={[
          styles.box,
          glassy && !focused && !error
            ? glassy.field
            : { backgroundColor: c.surface, borderColor: border, boxShadow: focused || error ? `0px 0px 0px 4px ${ring}` : e.control },
        ]}>
        <Icon size={19} color={error ? c.danger : focused ? c.focus : c.textSubtle} strokeWidth={2} />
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
        {ok ? (
          <Animated.View
            entering={ZoomIn.springify().damping(12)}
            style={[styles.valid, { backgroundColor: c.success }]}
            accessible
            accessibilityLabel={`${label}: tudo certo`}>
            <Check size={13} color={c.surface} strokeWidth={3.4} />
          </Animated.View>
        ) : null}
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
  field: { gap: space.sm },
  box: {
    minHeight: size.buttonHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingLeft: space.lg,
    paddingRight: space.xs,
  },
  input: { flex: 1, minHeight: size.touch, paddingVertical: space.sm },
  error: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  valid: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginRight: space.sm },
});
