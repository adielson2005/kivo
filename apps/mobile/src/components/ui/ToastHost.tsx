import { Sparkles, Target, X } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge } from '@/components/art/Badge';
import { haptic } from '@/lib/haptics';
import { useToasts } from '@/store/toasts';
import { useTheme } from '@/theme/ThemeProvider';
import { gutter, radius, size, space } from '@/theme/tokens';

import { Text } from './Text';

const DURATION = 3800;

/** Avisos discretos no topo: conquista, missão, nível. Um de cada vez, sem empilhar. */
export function ToastHost() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToasts((s) => s.queue[0]);
  const dismiss = useToasts((s) => s.dismiss);

  useEffect(() => {
    if (!toast) return;
    if (toast.kind !== 'info') haptic.success();
    const t = setTimeout(() => dismiss(toast.id), DURATION);
    return () => clearTimeout(t);
  }, [toast, dismiss]);

  if (!toast) return null;

  return (
    <View pointerEvents="box-none" style={[styles.host, { top: insets.top + space.sm }]}>
      <Animated.View
        key={toast.id}
        entering={FadeInUp.duration(240)}
        exiting={FadeOutUp.duration(200)}
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={[styles.toast, { backgroundColor: c.hero }]}>
        {toast.kind === 'achievement' ? (
          <Badge shape={toast.shape} glyph={toast.glyph} category={toast.category} size={44} />
        ) : (
          <View style={[styles.icon, { backgroundColor: c.accent }]}>
            {toast.kind === 'mission' ? (
              <Target size={20} color={c.onAccent} strokeWidth={2.6} />
            ) : (
              <Sparkles size={20} color={c.onAccent} strokeWidth={2.6} />
            )}
          </View>
        )}
        <View style={styles.text}>
          <Text variant="eyebrow" color={c.onHeroMuted}>
            {toast.kind === 'achievement' ? 'Conquista desbloqueada' : toast.kind === 'mission' ? 'Missão' : toast.kind === 'level' ? 'Novo nível' : 'Aviso'}
          </Text>
          <Text variant="bodyStrong" color={c.onHero}>
            {toast.title}
          </Text>
          {toast.body ? (
            <Text variant="caption" color={c.onHeroMuted} numberOfLines={2}>
              {toast.body}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar aviso"
          onPress={() => dismiss(toast.id)}
          hitSlop={8}
          style={styles.close}>
          <X size={18} color={c.onHeroMuted} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: gutter, zIndex: 500 },
  toast: {
    width: '100%',
    maxWidth: size.maxContentWidth,
    borderRadius: radius.lg,
    padding: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  icon: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
  close: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
});
