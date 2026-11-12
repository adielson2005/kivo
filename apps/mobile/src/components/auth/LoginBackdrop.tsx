import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';
import { palette } from '@/theme/tokens';

import { Aurora } from './Aurora';

/** Testes: sem laços (ver jest.setup.js). */
const STATIC = (globalThis as { __KIVO_STATIC_MASCOT__?: boolean }).__KIVO_STATIC_MASCOT__ === true;

export type Pointer = { x: SharedValue<number>; y: SharedValue<number> };

/**
 * Fundo da tela de entrada, o mesmo em qualquer tamanho: a aurora da marca, com
 * profundidade — no computador ela acompanha o mouse (paralaxe) — e, de vez em quando,
 * uma estrela cadente. Puramente decorativo.
 */
export function LoginBackdrop({ pointer }: { pointer: Pointer }) {
  const { reduceMotion } = useTheme();
  const live = !reduceMotion && !STATIC;
  const deep = useAnimatedStyle(() => ({
    transform: [{ translateX: pointer.x.value * -14 }, { translateY: pointer.y.value * -10 }, { scale: 1.06 }],
  }));
  return (
    <View style={[StyleSheet.absoluteFill, styles.clip]} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Animated.View style={[StyleSheet.absoluteFill, deep]}>
        <Aurora />
      </Animated.View>
      <ShootingStar live={live} top="14%" delay={2500} />
      <ShootingStar live={live} top="46%" delay={9000} />
      {/* Escurece de leve a parte de baixo: o formulário e as pílulas ganham contraste. */}
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="login-vignette" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.55" stopColor={palette.navy950} stopOpacity={0} />
            <Stop offset="1" stopColor={palette.navy950} stopOpacity={0.55} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#login-vignette)" />
      </Svg>
    </View>
  );
}

/** Um risco de luz que cruza o céu na diagonal e some — a cada ~12 s. */
function ShootingStar({ live, top, delay }: { live: boolean; top: `${number}%`; delay: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(t);
    if (!live) return;
    t.value = 0;
    t.value = withDelay(
      delay,
      withRepeat(withSequence(withTiming(1, { duration: 1100, easing: Easing.in(Easing.quad) }), withDelay(11000, withTiming(0, { duration: 0 }))), -1, false),
    );
    return () => cancelAnimation(t);
  }, [live, delay, t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value === 0 ? 0 : t.value < 0.2 ? t.value * 5 : 1 - (t.value - 0.2) / 0.8,
    transform: [{ translateX: -200 + t.value * 1400 }, { translateY: t.value * 260 }, { rotate: '12deg' }],
  }));
  if (!live) return null;
  return (
    <Animated.View style={[styles.star, { top }, style]}>
      <Svg width={140} height={2}>
        <Defs>
          <LinearGradient id={`streak-${top}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={palette.ivory100} stopOpacity={0} />
            <Stop offset="1" stopColor={palette.ivory100} stopOpacity={0.9} />
          </LinearGradient>
        </Defs>
        <Rect width={140} height={2} rx={1} fill={`url(#streak-${top})`} />
      </Svg>
    </Animated.View>
  );
}

/** Pontos do mouse (de -1 a 1) para a paralaxe; parados em 0 no celular. */
export function usePointer(): Pointer & { move: (px: number, py: number) => void } {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  return {
    x,
    y,
    move: (px, py) => {
      x.value = withTiming(px, { duration: 500, easing: Easing.out(Easing.cubic) });
      y.value = withTiming(py, { duration: 500, easing: Easing.out(Easing.cubic) });
    },
  };
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  star: { position: 'absolute', left: 0 },
});
