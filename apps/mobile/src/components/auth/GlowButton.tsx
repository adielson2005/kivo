import type { LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { palette, radius, size, space } from '@/theme/tokens';

/** Testes: sem laços infinitos (ver jest.setup.js). */
const STATIC = (globalThis as { __KIVO_STATIC_MASCOT__?: boolean }).__KIVO_STATIC_MASCOT__ === true;

type Props = {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
};

/**
 * Ação principal em destaque: degradê laranja da marca, brilho que atravessa
 * o botão de tempos em tempos e seta que "chama" para frente. Texto marinho
 * sobre laranja (contraste 6,9:1). Sem animação com "reduzir movimento".
 */
export function GlowButton({ label, onPress, icon: Icon, loading = false, disabled = false, testID }: Props) {
  const { reduceMotion } = useTheme();
  const live = !reduceMotion && !STATIC;
  const inactive = disabled || loading;
  const [width, setWidth] = useState(0);
  const sweep = useSharedValue(0);
  const nudge = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(sweep);
    cancelAnimation(nudge);
    if (!live || !width || inactive) return;
    sweep.value = 0;
    sweep.value = withRepeat(
      withSequence(withDelay(2600, withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) })), withTiming(0, { duration: 0 })),
      -1,
      false,
    );
    nudge.value = withRepeat(
      withSequence(withDelay(2600, withTiming(1, { duration: 220 })), withTiming(0, { duration: 260 }), withTiming(1, { duration: 220 }), withTiming(0, { duration: 260 })),
      -1,
      false,
    );
    return () => {
      cancelAnimation(sweep);
      cancelAnimation(nudge);
    };
  }, [live, width, inactive, sweep, nudge]);

  const shine = useAnimatedStyle(() => ({ transform: [{ translateX: -140 + sweep.value * (width + 280) }, { skewX: '-20deg' }] }));
  const arrow = useAnimatedStyle(() => ({ transform: [{ translateX: nudge.value * 4 }] }));

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={(s) => [
        styles.wrap,
        { opacity: disabled && !loading ? 0.6 : 1, transform: [{ scale: s.pressed ? 0.985 : isHovered(s) ? 1.01 : 1 }] },
        isHovered(s) && !inactive ? styles.hover : null,
      ]}>
      <View style={[StyleSheet.absoluteFill, styles.clip]} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="glow-btn" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={palette.orange400} />
              <Stop offset="0.55" stopColor={palette.orange500} />
              <Stop offset="1" stopColor={palette.orange600} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#glow-btn)" />
        </Svg>
        <Animated.View style={[styles.shine, shine]}>
          {/* Cada <Svg> é uma tela própria no Android/iOS: o degradê fica aqui dentro. */}
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="glow-shine" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.45} />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#glow-shine)" />
          </Svg>
        </Animated.View>
        {/* Reflexo na borda de cima: dá volume */}
        <View style={styles.highlight} />
      </View>
      <View style={styles.row}>
        {loading ? (
          <ActivityIndicator color={palette.navy900} />
        ) : (
          <>
            <Text variant="button" color={palette.navy900}>
              {label}
            </Text>
            {Icon ? (
              <Animated.View style={arrow}>
                <Icon size={19} color={palette.navy900} strokeWidth={2.6} />
              </Animated.View>
            ) : null}
          </>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: size.buttonHeight + 2,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 10px 24px rgba(255, 122, 47, 0.38)',
  },
  hover: { boxShadow: '0px 14px 30px rgba(255, 122, 47, 0.5)' },
  clip: { borderRadius: radius.md, overflow: 'hidden' },
  shine: { position: 'absolute', top: 0, bottom: 0, width: 110 },
  highlight: { position: 'absolute', left: 1, right: 1, top: 1, height: 1, backgroundColor: 'rgba(255, 255, 255, 0.55)', borderRadius: radius.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
