import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import type { AuthMode } from '@/domain/auth';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space } from '@/theme/tokens';

const options: { value: AuthMode; label: string }[] = [
  { value: 'signin', label: 'Entrar' },
  { value: 'signup', label: 'Criar conta' },
];

/** "Entrar | Criar conta": controle segmentado; a aba escolhida desliza com uma mola suave. */
export function AuthTabs({ value, onChange }: { value: AuthMode; onChange: (mode: AuthMode) => void }) {
  const { c, e, scheme, reduceMotion } = useTheme();
  const [width, setWidth] = useState(0);
  const index = value === 'signin' ? 0 : 1;
  const x = useSharedValue(index);

  useEffect(() => {
    x.value = reduceMotion ? index : withSpring(index, { damping: 20, stiffness: 260, mass: 0.8 });
  }, [index, reduceMotion, x]);

  const half = Math.max(0, (width - 6) / 2);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * half }] }));

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel="Entrar ou criar conta"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.track, { backgroundColor: c.surfaceMuted }]}>
      {width ? (
        <Animated.View
          style={[
            styles.pill,
            { width: half, backgroundColor: scheme === 'dark' ? c.surfacePressed : c.surface, boxShadow: e.card },
            pill,
          ]}
        />
      ) : null}
      {options.map((o) => {
        const selected = o.value === value;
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
            <Text variant="callout" color={selected ? 'text' : 'textMuted'} style={selected ? styles.selected : null}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: 3, borderRadius: radius.md },
  pill: {
    position: 'absolute',
    left: 3,
    top: 3,
    bottom: 3,
    borderRadius: radius.md - 3,
  },
  selected: { fontFamily: fontFamily.bold },
  tab: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm },
});
