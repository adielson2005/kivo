import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLayout } from '@/hooks/useLayout';
import { useTabBarInset } from '@/hooks/useTabBarInset';
import { useTheme } from '@/theme/ThemeProvider';
import { gutter, size, space } from '@/theme/tokens';

type ScreenProps = {
  children: ReactNode;
  /** Barra superior (TopBar). Sem ela, a tela respeita a área segura do topo. */
  topBar?: ReactNode;
  /** Área fixa inferior para a ação principal — ao alcance do polegar. */
  footer?: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  contentStyle?: ViewStyle;
  background?: string;
  testID?: string;
  /** Espaço vertical entre os blocos da tela. */
  gap?: number;
  /**
   * narrow: coluna de leitura (aulas, formulários, listas).
   * wide: telas principais — no desktop usam até 1080 pt e duas colunas.
   */
  width?: 'narrow' | 'wide';
};

export function Screen({
  children,
  topBar,
  footer,
  scroll = true,
  padded = true,
  contentStyle,
  background,
  testID,
  gap = space['2xl'],
  width = 'narrow',
}: ScreenProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { desktop } = useLayout();
  // Nas abas do celular, a barra inferior flutua sobre o conteúdo: a rolagem termina acima dela.
  const tabInset = useTabBarInset();
  const maxWidth = desktop && width === 'wide' ? size.maxWideWidth : size.maxContentWidth;

  const inner = [
    styles.content,
    { gap, maxWidth },
    padded && { paddingHorizontal: desktop ? space['3xl'] : gutter },
    !topBar && { paddingTop: insets.top + (desktop ? space['3xl'] : space.md) },
    contentStyle,
  ];

  return (
    <View testID={testID} style={[styles.root, { backgroundColor: background ?? c.bg }]}>
      {topBar}
      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: (footer ? space.xl : space['4xl']) + (footer ? 0 : tabInset) }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={inner}>{children}</View>
        </ScrollView>
      ) : (
        <View style={[styles.flex, styles.scrollContent, !footer && { paddingBottom: tabInset }]}>
          <View style={[inner, styles.flex]}>{children}</View>
        </View>
      )}
      {footer ? (
        <View
          style={[
            styles.footer,
            {
              paddingBottom: tabInset || Math.max(insets.bottom, space.lg),
              borderTopColor: c.border,
              backgroundColor: background ?? c.bg,
            },
          ]}>
          <View style={styles.footerInner}>{footer}</View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { alignItems: 'center' },
  content: { width: '100%', maxWidth: size.maxContentWidth },
  footer: {
    paddingTop: space.md,
    paddingHorizontal: gutter,
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  footerInner: { width: '100%', maxWidth: size.maxContentWidth, gap: space.sm },
});
