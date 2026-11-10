import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';
import { palette } from '@/theme/tokens';

/** Testes: sem laços infinitos (ver jest.setup.js). */
const STATIC = (globalThis as { __KIVO_STATIC_MASCOT__?: boolean }).__KIVO_STATIC_MASCOT__ === true;

/** Fundo de base da aurora (o mesmo marinho nos dois temas: é a "vitrine" da marca). */
export const AURORA_BASE = '#081030';

type Blob = { id: string; color: string; opacity: number; size: string; at: { left?: string; right?: string; top?: string; bottom?: string }; drift: number; duration: number; delay: number };

const blobs: Blob[] = [
  { id: 'a', color: palette.blue500, opacity: 0.55, size: '95%', at: { right: '-35%', top: '-30%' }, drift: 22, duration: 11000, delay: 0 },
  { id: 'b', color: palette.orange500, opacity: 0.22, size: '80%', at: { left: '-35%', bottom: '-30%' }, drift: 18, duration: 13000, delay: 800 },
  { id: 'c', color: palette.blue400, opacity: 0.18, size: '70%', at: { left: '-10%', top: '5%' }, drift: 14, duration: 9000, delay: 400 },
];

/**
 * Fundo "aurora" da marca: marinho profundo com manchas de luz azul e laranja
 * que flutuam devagar, mais uma grade de pontos discreta. Puramente decorativo.
 */
export function Aurora({ dots = true }: { dots?: boolean }) {
  const { reduceMotion } = useTheme();
  const live = !reduceMotion && !STATIC;
  return (
    <View style={[StyleSheet.absoluteFill, styles.root]} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="aurora-base" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#060C22" />
            <Stop offset="0.55" stopColor={palette.navy900} />
            <Stop offset="1" stopColor="#0F1D4A" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#aurora-base)" />
      </Svg>
      {blobs.map((b) => (
        <DriftBlob key={b.id} blob={b} live={live} />
      ))}
      {dots ? (
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <Pattern id="aurora-dots" width={24} height={24} patternUnits="userSpaceOnUse">
              <Circle cx={2} cy={2} r={1.1} fill={palette.ivory100} opacity={0.1} />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#aurora-dots)" />
        </Svg>
      ) : null}
    </View>
  );
}

function DriftBlob({ blob, live }: { blob: Blob; live: boolean }) {
  const t = useSharedValue(0.5);
  useEffect(() => {
    cancelAnimation(t);
    if (!live) return;
    t.value = 0;
    t.value = withDelay(blob.delay, withRepeat(withTiming(1, { duration: blob.duration, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(t);
  }, [live, blob.delay, blob.duration, t]);
  const drift = useAnimatedStyle(() => ({
    transform: [{ translateX: (t.value * 2 - 1) * blob.drift }, { translateY: (1 - t.value * 2) * blob.drift * 0.6 }, { scale: 0.95 + t.value * 0.1 }],
  }));
  return (
    <Animated.View style={[styles.blob, blob.at as object, { width: blob.size as `${number}%`, aspectRatio: 1 }, drift]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`aurora-${blob.id}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={blob.color} stopOpacity={blob.opacity} />
            <Stop offset="0.6" stopColor={blob.color} stopOpacity={blob.opacity * 0.25} />
            <Stop offset="1" stopColor={blob.color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={50} cy={50} r={50} fill={`url(#aurora-${blob.id})`} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden', backgroundColor: AURORA_BASE },
  blob: { position: 'absolute' },
});
