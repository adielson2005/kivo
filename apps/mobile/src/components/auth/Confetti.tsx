import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import { palette } from '@/theme/tokens';

/** Testes: sem animação (ver jest.setup.js). */
const STATIC = (globalThis as { __KIVO_STATIC_MASCOT__?: boolean }).__KIVO_STATIC_MASCOT__ === true;

const COLORS = [palette.orange500, palette.orange400, palette.blue500, palette.blue400, palette.teal400, palette.amber400, palette.ivory100];
const COUNT = 30;
const DURATION = 1300;

type Piece = { angle: number; speed: number; spin: number; color: string; w: number; h: number; round: boolean };

/** Sempre os mesmos pedaços (sem aleatoriedade): a explosão é igual em toda comemoração. */
function pieces(): Piece[] {
  return Array.from({ length: COUNT }, (_, i) => {
    const t = (i * 137.508) % 360; // ângulo dourado: espalha bem sem sortear
    return {
      angle: (t * Math.PI) / 180,
      speed: 0.55 + ((i * 37) % 45) / 100,
      spin: ((i * 53) % 540) - 270,
      color: COLORS[i % COLORS.length]!,
      w: i % 3 === 0 ? 7 : 6,
      h: i % 3 === 0 ? 7 : 11,
      round: i % 3 === 0,
    };
  });
}

const PIECES = pieces();

/**
 * Explosão de confete nas cores da marca, saindo do centro (o mascote) quando a
 * conta dá certo. Puramente decorativa; não aparece com "reduzir movimento".
 */
export function Confetti({ active, radius = 170 }: { active: boolean; radius?: number }) {
  const { reduceMotion } = useTheme();
  const t = useSharedValue(0);
  const live = !reduceMotion && !STATIC;

  useEffect(() => {
    if (!active || !live) return;
    t.value = 0;
    t.value = withTiming(1, { duration: DURATION, easing: Easing.out(Easing.quad) });
  }, [active, live, t]);

  if (!active || !live) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={styles.origin}>
        {PIECES.map((p, i) => (
          <Bit key={i} piece={p} t={t} radius={radius} />
        ))}
      </View>
    </View>
  );
}

function Bit({ piece, t, radius }: { piece: Piece; t: SharedValue<number>; radius: number }) {
  const style = useAnimatedStyle(() => {
    const p = t.value;
    const reach = radius * piece.speed;
    // Sai em linha reta e a gravidade puxa para baixo no fim.
    const x = Math.cos(piece.angle) * reach * p;
    const y = Math.sin(piece.angle) * reach * p * 0.8 + p * p * radius * 0.55;
    return {
      opacity: p < 0.75 ? 1 : 1 - (p - 0.75) / 0.25,
      transform: [{ translateX: x }, { translateY: y }, { rotate: `${piece.spin * p}deg` }, { scale: 0.6 + Math.min(p * 3, 1) * 0.4 }],
    };
  });
  return (
    <Animated.View
      style={[
        styles.bit,
        { width: piece.w, height: piece.h, marginLeft: -piece.w / 2, marginTop: -piece.h / 2, backgroundColor: piece.color, borderRadius: piece.round ? piece.w : 2 },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  origin: { position: 'absolute', left: '50%', top: '48%', width: 0, height: 0 },
  bit: { position: 'absolute', left: 0, top: 0 },
});
