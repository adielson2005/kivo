import { LogIn, UserRound } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import type { AuthMode } from '@/domain/auth';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const options: { value: AuthMode; label: string; icon: typeof LogIn }[] = [
  { value: 'signin', label: 'Entrar', icon: LogIn },
  { value: 'signup', label: 'Criar conta', icon: UserRound },
];

/** "Entrar | Criar conta" com um indicador que desliza (mola suave) para a aba escolhida. */
export function AuthTabs({ value, onChange }: { value: AuthMode; onChange: (mode: AuthMode) => void }) {
  const { c, reduceMotion } = useTheme();
  const [width, setWidth] = useState(0);
  const index = value === 'signin' ? 0 : 1;
  const x = useSharedValue(index);

  useEffect(() => {
    x.value = reduceMotion ? index : withSpring(index, { damping: 18, stiffness: 220, mass: 0.8 });
  }, [index, reduceMotion, x]);

  const half = Math.max(0, (width - 8) / 2);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * half }] }));

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel="Entrar ou criar conta"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.track, { backgroundColor: c.surfaceMuted, borderColor: c.border }]}>
      {width ? <Animated.View style={[styles.pill, { width: half, backgroundColor: c.accent }, pill]} /> : null}
      {options.map((o) => {
        const selected = o.value === value;
        const Icon = o.icon;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              haptic.tap();
              onChange(o.value);
            }}
            style={styles.tab}>
            <View style={styles.tabContent}>
              <Icon size={17} color={selected ? c.onAccent : c.textMuted} strokeWidth={2.4} />
              <Text variant="bodyStrong" color={selected ? 'onAccent' : 'textMuted'}>
                {o.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: 4, borderRadius: radius.md + 2, borderWidth: 1 },
  pill: {
    position: 'absolute',
    left: 4,
    top: 4,
    bottom: 4,
    borderRadius: radius.md - 2,
    boxShadow: '0px 3px 10px rgba(255, 122, 47, 0.28)',
  },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm },
  tabContent: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
