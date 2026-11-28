/**
 * As peças de "estúdio" das videoaulas: o fundo em movimento, a faixa colorida que varre a tela
 * na troca de cena, o confete dos acertos e o cartão de capítulo. Com "menos movimento" (do
 * aparelho ou do app), nada se mexe sozinho: as peças aparecem paradas.
 */
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInLeft,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space } from '@/theme/tokens';

import { STATIC_MOTION, STUDIO, VIVID } from './palette';

const useStill = () => {
  const { reduceMotion } = useTheme();
  return reduceMotion || STATIC_MOTION;
};

/** Um laço suave de ida e volta (0 → 1 → 0), parado com "menos movimento". */
function useLoop(ms: number, delay = 0) {
  const still = useStill();
  const t = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration: ms, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [still, ms, delay, t]);
  return t;
}

/** O fundo do vídeo: degradê escuro, brilho nas cores da matéria, bolhas e um anel girando. */
export function Backdrop({ colors }: { colors: [string, string] }) {
  const still = useStill();
  const a = useLoop(7000);
  const b = useLoop(9000, 800);
  const spin = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    spin.value = withRepeat(withTiming(360, { duration: 26000, easing: Easing.linear }), -1, false);
  }, [still, spin]);

  const blobA = useAnimatedStyle(() => ({ transform: [{ translateX: -40 + a.value * 90 }, { translateY: -20 + a.value * 40 }, { scale: 1 + a.value * 0.15 }] }));
  const blobB = useAnimatedStyle(() => ({ transform: [{ translateX: 30 - b.value * 80 }, { translateY: 20 - b.value * 50 }] }));
  const ring = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="studio-bg" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={STUDIO.bg} />
            <Stop offset="1" stopColor={STUDIO.bgDeep} />
          </LinearGradient>
          <RadialGradient id="studio-glow" cx="85%" cy="10%" r="65%">
            <Stop offset="0" stopColor={colors[0]} stopOpacity="0.38" />
            <Stop offset="1" stopColor={colors[0]} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="studio-glow2" cx="5%" cy="100%" r="60%">
            <Stop offset="0" stopColor={colors[1]} stopOpacity="0.28" />
            <Stop offset="1" stopColor={colors[1]} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#studio-bg)" />
        <Rect width="100%" height="100%" fill="url(#studio-glow)" />
        <Rect width="100%" height="100%" fill="url(#studio-glow2)" />
        {/* Grade de pontinhos, como papel quadriculado de estúdio. */}
        {Array.from({ length: 8 }, (_, r) =>
          Array.from({ length: 14 }, (_, c) => <Circle key={`${r}-${c}`} cx={`${4 + c * 7}%`} cy={`${6 + r * 12.5}%`} r={1.1} fill="#FFFFFF" opacity={0.07} />),
        )}
      </Svg>
      <Animated.View style={[styles.blob, styles.blobA, { backgroundColor: colors[0] }, blobA]} />
      <Animated.View style={[styles.blob, styles.blobB, { backgroundColor: colors[1] }, blobB]} />
      <Animated.View style={[styles.ring, { borderColor: colors[1] }, ring]} />
    </View>
  );
}

/**
 * A faixa que varre a tela na troca de cena, como uma transição de vídeo editado. Muda de cor a
 * cada troca (`trigger`).
 */
export function Wipe({ trigger }: { trigger: number }) {
  const still = useStill();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(-1);
  useEffect(() => {
    if (still || trigger === 0) return;
    x.value = -1;
    x.value = withTiming(1.4, { duration: 560, easing: Easing.inOut(Easing.cubic) });
  }, [trigger, still, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * width }, { skewX: '-18deg' }] }));
  const color = VIVID[trigger % VIVID.length];
  return (
    <View style={[StyleSheet.absoluteFill, styles.clip]} pointerEvents="none" onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      {still ? null : (
        <>
          <Animated.View style={[styles.wipe, { backgroundColor: color, width: width * 0.32 }, style]} />
          <Animated.View style={[styles.wipe, styles.wipeThin, { backgroundColor: STUDIO.ink, width: width * 0.04, left: width * 0.36 }, style]} />
        </>
      )}
    </View>
  );
}

/** Um número "sorteado" de 0 a 1, sempre o mesmo para a mesma chuva e o mesmo pedaço. */
const noise = (burst: number, i: number, k: number) => {
  const v = Math.sin(burst * 127.1 + i * 311.7 + k * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Confete dos acertos: uma chuva colorida rápida, que some sozinha. */
export function Confetti({ burst }: { burst: number }) {
  const still = useStill();
  const pieces = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        x: noise(burst, i, 1),
        drift: (noise(burst, i, 2) - 0.5) * 120,
        delay: noise(burst, i, 3) * 220,
        spin: (noise(burst, i, 4) - 0.5) * 720,
        color: VIVID[i % VIVID.length],
        round: i % 3 === 0,
      })),
    [burst],
  );
  if (still || burst === 0) return null;
  return (
    <View style={[StyleSheet.absoluteFill, styles.clip]} pointerEvents="none">
      {pieces.map((p, i) => (
        <Piece key={`${burst}-${i}`} {...p} />
      ))}
    </View>
  );
}

function Piece({ x, drift, delay, spin, color, round }: { x: number; drift: number; delay: number; spin: number; color: string; round: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }));
  }, [delay, t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.85 ? 1 : (1 - t.value) / 0.15,
    transform: [{ translateY: -20 + t.value * 380 }, { translateX: t.value * drift }, { rotate: `${t.value * spin}deg` }],
  }));
  return <Animated.View style={[styles.piece, round && styles.pieceRound, { left: `${x * 100}%`, backgroundColor: color }, style]} />;
}

/** O cartão de capítulo: número grande, título e uma faixa que corre. */
export function ChapterCard({ number, total, title, accent }: { number: number; total: number; title: string; accent: string }) {
  return (
    <View style={styles.chapter} testID="video-chapter-card">
      <Animated.Text entering={ZoomIn.springify().damping(12)} style={[styles.chapterNumber, { color: accent }]}>
        {String(number).padStart(2, '0')}
      </Animated.Text>
      <View style={styles.chapterText}>
        <Animated.View entering={FadeInLeft.delay(120)}>
          <Text variant="eyebrow" color={STUDIO.muted}>
            Capítulo {number} de {total}
          </Text>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(220).springify()}>
          <Text variant="title" color={STUDIO.ink}>
            {title}
          </Text>
        </Animated.View>
        <Animated.View entering={FadeIn.delay(380)} style={[styles.chapterBar, { backgroundColor: accent }]} />
      </View>
    </View>
  );
}

/** Uma etiqueta no canto do vídeo (o capítulo atual, a pontuação). */
export function Chip({ children, tone = STUDIO.panel }: { children: ReactNode; tone?: string }) {
  return <View style={[styles.chip, { backgroundColor: tone }]}>{children}</View>;
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  blob: { position: 'absolute', borderRadius: 999, opacity: 0.16 },
  blobA: { width: 260, height: 260, top: -80, right: -60 },
  blobB: { width: 200, height: 200, bottom: -70, left: -40 },
  ring: { position: 'absolute', width: 220, height: 220, borderRadius: 110, borderWidth: 2, borderStyle: 'dashed', opacity: 0.22, bottom: -90, right: 40 },
  wipe: { position: 'absolute', top: -40, bottom: -40, left: 0, opacity: 0.9 },
  wipeThin: { opacity: 0.5 },
  piece: { position: 'absolute', top: 0, width: 8, height: 14, borderRadius: 2 },
  pieceRound: { width: 10, height: 10, borderRadius: 5 },
  chapter: { flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingVertical: space.xl, paddingHorizontal: space.md },
  chapterNumber: { fontFamily: fontFamily.extrabold, fontSize: 88, lineHeight: 92, letterSpacing: -4 },
  chapterText: { flex: 1, gap: space.xs },
  chapterBar: { height: 5, width: 80, borderRadius: 3, marginTop: space.sm },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 10, borderRadius: radius.full, flexShrink: 1, minWidth: 0 },
});
