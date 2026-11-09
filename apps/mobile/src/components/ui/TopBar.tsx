import { type Href, useRouter } from 'expo-router';
import { ArrowLeft, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLayout } from '@/hooks/useLayout';
import { useTheme } from '@/theme/ThemeProvider';
import { gutter, size, space } from '@/theme/tokens';

import { IconButton } from './IconButton';
import { Text } from './Text';

type TopBarProps = {
  title?: string;
  /** "close" para fluxos focados (aula, jogo); "back" para navegação comum. */
  leading?: 'back' | 'close' | 'none';
  fallbackHref?: Href;
  onLeadingPress?: () => void;
  right?: ReactNode;
  /** Conteúdo central alternativo (ex.: barra de progresso da aula). */
  center?: ReactNode;
  background?: string;
  /** Acompanha a largura da tela (Screen width="wide") no desktop. */
  width?: 'narrow' | 'wide';
};

export function TopBar({
  title,
  leading = 'back',
  fallbackHref = '/',
  onLeadingPress,
  right,
  center,
  background,
  width = 'narrow',
}: TopBarProps) {
  const { c } = useTheme();
  const { desktop } = useLayout();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const goBack = () => {
    if (onLeadingPress) return onLeadingPress();
    if (router.canGoBack()) router.back();
    else router.replace(fallbackHref);
  };

  return (
    <View style={{ paddingTop: insets.top, backgroundColor: background ?? c.bg, alignItems: 'center' }}>
      <View style={[styles.bar, desktop && width === 'wide' && { maxWidth: size.maxWideWidth, paddingHorizontal: space['3xl'] - space.md }]}>
        <View style={styles.side}>
          {leading !== 'none' ? (
            <IconButton
              icon={leading === 'close' ? X : ArrowLeft}
              label={leading === 'close' ? 'Fechar' : 'Voltar'}
              onPress={goBack}
              testID="topbar-leading"
            />
          ) : null}
        </View>
        <View style={styles.center}>
          {center ??
            (title ? (
              <Text variant="subheading" numberOfLines={1} accessibilityRole="header">
                {title}
              </Text>
            ) : null)}
        </View>
        <View style={[styles.side, styles.right]}>{right}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    // Acompanha a coluna de conteúdo em tablets e na web.
    width: '100%',
    maxWidth: size.maxContentWidth + gutter * 2,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.sm,
    gap: space.xs,
  },
  side: { minWidth: size.touch, flexDirection: 'row', alignItems: 'center' },
  right: { justifyContent: 'flex-end' },
  center: { flex: 1, alignItems: 'center', paddingHorizontal: space.xs },
});
