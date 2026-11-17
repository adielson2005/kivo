import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { Text } from './Text';

type SectionProps = {
  /** Título curto da seção (ex.: "Conta", "Termos · 12"), quando não há `title`. */
  eyebrow?: string;
  title?: string;
  action?: { label: string; onPress: () => void };
  children: ReactNode;
  style?: ViewStyle;
};

/**
 * Seção de uma tela: um título (e, à direita, uma ação) e o conteúdo. Um título só —
 * `title` quando houver; senão o rótulo curto (`eyebrow`) faz o papel de título.
 */
export function Section({ eyebrow, title, action, children, style }: SectionProps) {
  const label = title ?? eyebrow;
  return (
    <View style={[styles.section, style]}>
      {label ? (
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text variant={title ? 'heading' : 'subheading'} accessibilityRole="header">
              {label}
            </Text>
          </View>
          {action ? <TextLink label={action.label} onPress={action.onPress} /> : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      hitSlop={12}
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
      {(s) => (
        <Text variant="caption" color="primary" style={isHovered(s) ? styles.underline : null}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

type TagProps = { label: string; bg: string; fg: string; style?: ViewStyle };

/** Etiqueta pequena (categoria, nível, status). Cantos firmes. */
export function Tag({ label, bg, fg, style }: TagProps) {
  return (
    <View style={[styles.tag, { backgroundColor: bg }, style]}>
      <Text variant="small" color={fg} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Superfície de conteúdo. Use com moderação — prefira seções e listas. */
export function Surface({
  children,
  style,
  tone = 'surface',
}: {
  children: ReactNode;
  style?: ViewStyle | ViewStyle[];
  tone?: 'surface' | 'muted';
}) {
  const { c, e } = useTheme();
  return (
    <View
      style={[
        styles.surface,
        { backgroundColor: tone === 'surface' ? c.surface : c.surfaceMuted, borderColor: c.border, boxShadow: tone === 'surface' ? e.card : undefined },
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  headerText: { flex: 1, gap: space.xs },
  link: { paddingVertical: space.xs },
  underline: { textDecorationLine: 'underline' },
  tag: {
    alignSelf: 'flex-start',
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    borderRadius: radius.xs,
  },
  surface: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg },
});
