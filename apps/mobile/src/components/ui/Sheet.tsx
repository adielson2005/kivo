import { type ReactNode, useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { DESKTOP_WIDTH } from '@/hooks/useLayout';
import { useTheme } from '@/theme/ThemeProvider';
import { gutter, motion, radius, size, space } from '@/theme/tokens';

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Nome acessível do painel. */
  label: string;
  footer?: ReactNode;
};

/**
 * Painel leve, sem dependências extras.
 * Celular e tablet: sobe de baixo (bottom sheet), ao alcance do polegar.
 * Desktop: diálogo centralizado — no computador o olhar está no centro, não na borda.
 * Fecha pelo fundo, pelo botão voltar do Android, pelo Esc do navegador ou por ação interna.
 */
export function Sheet({ visible, onClose, children, label, footer }: SheetProps) {
  const { c, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const dialog = width >= DESKTOP_WIDTH;
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);

  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    const duration = reduceMotion ? 0 : motion.base + 40;
    if (visible) {
      progress.value = withTiming(1, {
        duration,
        easing: Easing.out(Easing.cubic),
      });
    } else if (mounted) {
      progress.value = withTiming(0, { duration: reduceMotion ? 0 : motion.base }, (finished) => {
        if (finished) scheduleOnRN(setMounted, false);
      });
    }
  }, [visible, mounted, progress, reduceMotion]);

  // Diálogo só "assenta" alguns pontos; o painel inferior percorre a altura.
  const travel = dialog ? 16 : 420;
  const backdrop = useAnimatedStyle(() => ({ opacity: progress.value }));
  const panel = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * travel }],
    opacity: 0.4 + progress.value * 0.6,
  }));

  if (!mounted) return null;

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.root, dialog && styles.rootDialog]}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }, backdrop]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Fechar painel" />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          accessibilityLabel={label}
          style={[
            styles.panel,
            dialog ? styles.dialog : null,
            {
              backgroundColor: c.surface,
              maxHeight: height * (dialog ? 0.82 : 0.88),
              paddingBottom: dialog ? space.xl : Math.max(insets.bottom, space.lg),
            },
            panel,
          ]}>
          {dialog ? null : <View style={[styles.grabber, { backgroundColor: c.borderStrong }]} />}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[styles.content, dialog && styles.contentDialog]}
            showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
          {footer ? <View style={[styles.footer, dialog && styles.footerDialog]}>{footer}</View> : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  rootDialog: { justifyContent: 'center', padding: space['3xl'] },
  panel: {
    width: '100%',
    maxWidth: size.maxContentWidth + gutter * 2,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: space.sm,
  },
  dialog: { maxWidth: 520, borderRadius: radius.xl, paddingTop: space.xl },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: space.sm,
  },
  scroll: { flexGrow: 0 },
  content: {
    paddingHorizontal: gutter,
    paddingTop: space.sm,
    paddingBottom: space.lg,
    gap: space.md,
  },
  contentDialog: { paddingHorizontal: space['2xl'] },
  footer: { paddingHorizontal: gutter, gap: space.sm },
  footerDialog: { paddingHorizontal: space['2xl'] },
});
