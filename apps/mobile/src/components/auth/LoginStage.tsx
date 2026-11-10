import { Flame, type LucideIcon, Sparkles } from 'lucide-react-native';
import { type ReactNode, useEffect } from 'react';
import { StyleSheet, Text as RNText, View, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeInRight,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Polygon, RadialGradient, Stop } from 'react-native-svg';

import { Mascot } from '@/components/mascot/Mascot';
import { MASCOT_RATIO } from '@/components/mascot/mascotSvg';
import { Text } from '@/components/ui/Text';
import type { LoginMood } from '@/domain/loginMascot';
import { useTheme } from '@/theme/ThemeProvider';
import { palette, radius, space, typography } from '@/theme/tokens';

/** Testes: sem laços infinitos (ver jest.setup.js). */
const STATIC = (globalThis as { __KIVO_STATIC_MASCOT__?: boolean }).__KIVO_STATIC_MASCOT__ === true;

/** Inclinação da órbita do chão (graus): quanto maior, mais "deitada". */
const TILT = 72;

type Props = {
  mood: LoginMood;
  /** Altura do mascote. */
  mascotSize: number;
  /** Altura do palco; sem valor, ocupa o espaço do contêiner. */
  height?: number;
  /** Menos enfeites em telas pequenas. */
  compact?: boolean;
};

/**
 * Palco da tela de entrada. O mascote fica num pedestal iluminado por um holofote,
 * com a órbita do ponto laranja girando no chão em 3D — metade passa atrás dele,
 * metade na frente. Em volta, cápsulas de vidro com código e conquistas flutuam.
 * O mascote reage ao formulário e fala num balão. Tudo para com "reduzir movimento".
 */
export function LoginStage({ mood, mascotSize, height, compact = false }: Props) {
  const { reduceMotion } = useTheme();
  const live = !reduceMotion && !STATIC;
  const spin = useSpin(live, 16000);
  const spinSlow = useSpin(live, 28000, true);

  const m = mascotSize;
  const mascotW = m * MASCOT_RATIO.full;
  const orbit = m * 1.5;
  const figW = Math.max(orbit, mascotW) + 8;
  const top = m * 0.12;
  const feetY = top + m * 0.965;
  const figH = feetY + orbit * 0.2;

  const chips: Chip[] = compact
    ? [
        { kind: 'code', text: '</>', at: { left: '4%', top: '6%' }, delay: 0 },
        { kind: 'xp', text: '+10 XP', icon: Sparkles, at: { right: '5%', top: '8%' }, delay: 500 },
        { kind: 'code', text: '{ }', at: { right: '8%', bottom: '6%' }, delay: 900 },
      ]
    : [
        { kind: 'code', text: '</>', at: { left: '3%', top: '6%' }, delay: 0 },
        { kind: 'xp', text: '+10 XP', icon: Sparkles, at: { right: '6%', top: '5%' }, delay: 500 },
        { kind: 'streak', text: '7 dias', icon: Flame, at: { right: '4%', bottom: '8%' }, delay: 1100 },
        { kind: 'code', text: '{ }', at: { left: '5%', bottom: '7%' }, delay: 800 },
        { kind: 'code', text: 'if', at: { left: '44%', top: '3%' }, delay: 300 },
      ];

  return (
    <View style={[styles.stage, height ? { height } : styles.fill]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {chips.map((chip, i) => (
          <FloatChip key={chip.text} chip={chip} live={live} order={i} />
        ))}
        <Twinkle style={{ left: '24%', top: '16%' }} live={live} delay={0} />
        <Twinkle style={{ right: '30%', top: '28%' }} live={live} delay={700} />
        <Twinkle style={{ left: '14%', bottom: '26%' }} live={live} delay={1400} />
        <Twinkle style={{ right: '18%', bottom: '30%' }} live={live} delay={2000} />
      </View>

      <View style={styles.row}>
        <Animated.View entering={ZoomIn.delay(120).duration(420)} style={{ width: figW, height: figH }}>
          {/* Luz: brilho azul e holofote de cima */}
          <Layer left={figW / 2} top={top + m * 0.45} size={m * 1.9}>
            <Glow size={m * 1.9} />
          </Layer>
          <Spotlight width={figW} height={feetY} live={live} />

          {/* Órbitas do chão: metade de trás (atrás do mascote) */}
          <OrbitHalf part="back" size={orbit * 1.35} centerY={feetY} figW={figW} spin={spinSlow} faint />
          <OrbitHalf part="back" size={orbit} centerY={feetY} figW={figW} spin={spin} />
          <Pedestal width={m * 1.12} centerY={feetY} figW={figW} />

          <Animated.View key={mood.pose} entering={FadeIn.duration(220)} style={[styles.mascot, { top, left: (figW - mascotW) / 2 }]}>
            <Mascot pose={mood.pose} face={mood.face} peek={mood.peek} size={m} animate={false} label={`Mascote da Kivo Lab: ${mood.line}`} />
          </Animated.View>

          {/* ...e metade da frente (passa na frente dos pés) */}
          <OrbitHalf part="front" size={orbit} centerY={feetY} figW={figW} spin={spin} />
          <OrbitHalf part="front" size={orbit * 1.35} centerY={feetY} figW={figW} spin={spinSlow} faint />
        </Animated.View>

        <Animated.View entering={FadeInRight.delay(380).duration(420)} style={styles.bubbleSlot}>
          <Animated.View key={mood.line} entering={FadeIn.duration(240)} style={styles.bubble} accessibilityLiveRegion="polite" testID="login-mascot-line">
            <View style={styles.tail} />
            <Text variant={compact ? 'caption' : 'callout'} color={palette.graphite900}>
              {mood.line}
            </Text>
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

// ── Movimento compartilhado ─────────────────────────────────────────

function useSpin(live: boolean, duration: number, reverse = false) {
  const turn = useSharedValue(0.1);
  useEffect(() => {
    cancelAnimation(turn);
    if (!live) return;
    turn.value = 0;
    turn.value = withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(turn);
  }, [live, duration, turn]);
  return { turn, reverse };
}

// ── Peças do palco ──────────────────────────────────────────────────

/** Posiciona um filho centralizado em (left, top). */
function Layer({ left, top, size, children }: { left: number; top: number; size: number; children: ReactNode }) {
  return (
    <View pointerEvents="none" style={[styles.abs, { left: left - size / 2, top: top - size / 2, width: size, height: size }]}>
      {children}
    </View>
  );
}

function Glow({ size }: { size: number }) {
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id="stage-glow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={palette.blue500} stopOpacity={0.6} />
          <Stop offset="0.5" stopColor={palette.blue500} stopOpacity={0.16} />
          <Stop offset="1" stopColor={palette.blue500} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#stage-glow)" />
    </Svg>
  );
}

/** Feixe de luz de cima até o pedestal; "respira" devagar. */
function Spotlight({ width, height, live }: { width: number; height: number; live: boolean }) {
  const o = useSharedValue(0.85);
  useEffect(() => {
    cancelAnimation(o);
    if (!live) return;
    o.value = withRepeat(withTiming(0.55, { duration: 2400, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(o);
  }, [live, o]);
  const fade = useAnimatedStyle(() => ({ opacity: o.value }));
  const w = width;
  return (
    <Animated.View pointerEvents="none" style={[styles.abs, { left: 0, top: 0, width: w, height }, fade]}>
      <Svg width={w} height={height}>
        <Defs>
          <LinearGradient id="stage-beam" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={palette.ivory100} stopOpacity={0} />
            <Stop offset="0.35" stopColor={palette.ivory100} stopOpacity={0.05} />
            <Stop offset="1" stopColor={palette.blue400} stopOpacity={0.16} />
          </LinearGradient>
        </Defs>
        <Polygon points={`${w * 0.42},0 ${w * 0.58},0 ${w * 0.86},${height} ${w * 0.14},${height}`} fill="url(#stage-beam)" />
      </Svg>
    </Animated.View>
  );
}

/** Pedestal elíptico com borda em degradê azul→laranja (as cores da marca). */
function Pedestal({ width, centerY, figW }: { width: number; centerY: number; figW: number }) {
  const h = width * 0.24;
  return (
    <View pointerEvents="none" style={[styles.abs, { left: (figW - width) / 2, top: centerY - h / 2, width, height: h }]}>
      <Svg width={width} height={h}>
        <Defs>
          <RadialGradient id="ped-fill" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={palette.blue500} stopOpacity={0.55} />
            <Stop offset="0.7" stopColor={palette.navy700} stopOpacity={0.5} />
            <Stop offset="1" stopColor={palette.navy800} stopOpacity={0.2} />
          </RadialGradient>
          <LinearGradient id="ped-rim" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={palette.blue400} stopOpacity={0.9} />
            <Stop offset="0.5" stopColor={palette.ivory100} stopOpacity={0.6} />
            <Stop offset="1" stopColor={palette.orange500} stopOpacity={0.9} />
          </LinearGradient>
        </Defs>
        <Ellipse cx={width / 2} cy={h / 2} rx={width / 2 - 2} ry={h / 2 - 2} fill="url(#ped-fill)" stroke="url(#ped-rim)" strokeWidth={2} />
      </Svg>
    </View>
  );
}

type Spin = { turn: SharedValue<number>; reverse: boolean };

/**
 * Metade de uma órbita inclinada em 3D. A mesma órbita é desenhada duas vezes,
 * recortada em cima (atrás do mascote) e embaixo (na frente) — assim o ponto laranja
 * passa por trás e pela frente dele.
 */
function OrbitHalf({ part, size, centerY, figW, spin, faint = false }: { part: 'back' | 'front'; size: number; centerY: number; figW: number; spin: Spin; faint?: boolean }) {
  const { turn, reverse } = spin;
  const rotate = useAnimatedStyle(() => ({
    transform: [{ perspective: 900 }, { rotateX: `${TILT}deg` }, { rotateZ: `${(reverse ? -1 : 1) * turn.value * 360}deg` }],
  }));
  const c = size / 2;
  const r = c - 10;
  const dots = faint
    ? [{ a: 120, r: 3.5, color: palette.blue400, halo: false }]
    : [
        { a: 0, r: 8, color: palette.orange500, halo: true },
        { a: 180, r: 5, color: palette.blue400, halo: true },
      ];
  return (
    <View
      pointerEvents="none"
      style={[styles.abs, styles.clip, { left: (figW - size) / 2, top: part === 'back' ? centerY - c : centerY, width: size, height: c }]}>
      <Animated.View style={[styles.abs, { left: 0, top: part === 'back' ? 0 : -c, width: size, height: size }, rotate]}>
        <Svg width={size} height={size}>
          <Circle
            cx={c}
            cy={c}
            r={r}
            fill="none"
            stroke={faint ? palette.ivory100 : palette.blue400}
            strokeOpacity={faint ? 0.14 : 0.55}
            strokeWidth={faint ? 2 : 3}
            strokeDasharray={faint ? '2 12' : '3 9'}
            strokeLinecap="round"
          />
          {dots.map((d) => {
            const rad = (d.a * Math.PI) / 180;
            const x = c + r * Math.cos(rad);
            const y = c + r * Math.sin(rad);
            return (
              <G key={d.a}>
                {d.halo ? <Circle cx={x} cy={y} r={d.r * 2.4} fill={d.color} opacity={0.25} /> : null}
                <Circle cx={x} cy={y} r={d.r} fill={d.color} />
              </G>
            );
          })}
        </Svg>
      </Animated.View>
    </View>
  );
}

type Chip = { kind: 'code' | 'xp' | 'streak'; text: string; icon?: LucideIcon; at: ViewStyle; delay: number };

/** Cápsula de vidro flutuando: trechos de código e pequenas conquistas. */
function FloatChip({ chip, live, order }: { chip: Chip; live: boolean; order: number }) {
  const f = useSharedValue(0.5);
  useEffect(() => {
    cancelAnimation(f);
    if (!live) return;
    f.value = 0;
    f.value = withDelay(chip.delay, withRepeat(withTiming(1, { duration: 2600 + chip.delay, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(f);
  }, [live, chip.delay, f]);
  const tilt = chip.kind === 'code' ? (order % 2 === 0 ? 4 : -5) : order % 2 === 0 ? -4 : 3;
  const float = useAnimatedStyle(() => ({ transform: [{ translateY: (f.value * 2 - 1) * 6 }, { rotate: `${tilt}deg` }] }));
  const accent = chip.kind !== 'code';
  const Icon = chip.icon;
  return (
    <Animated.View entering={FadeIn.delay(500 + order * 120).duration(500)} style={[styles.chip, chip.at, accent ? styles.chipAccent : null, float]}>
      {Icon ? <Icon size={13} color={palette.orange400} strokeWidth={2.6} /> : null}
      <RNText style={accent ? styles.chipLabel : [typography.code, styles.chipCode]}>{chip.text}</RNText>
    </Animated.View>
  );
}

/** Estrelinha que acende e apaga. */
function Twinkle({ style, live, delay }: { style: ViewStyle; live: boolean; delay: number }) {
  const o = useSharedValue(0.6);
  useEffect(() => {
    cancelAnimation(o);
    if (!live) return;
    o.value = 0.15;
    o.value = withDelay(delay, withRepeat(withTiming(0.95, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(o);
  }, [live, delay, o]);
  const fade = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: 0.6 + o.value * 0.5 }] }));
  return <Animated.View style={[styles.star, style, fade]} />;
}

const styles = StyleSheet.create({
  stage: { width: '100%', justifyContent: 'center' },
  fill: { flex: 1 },
  abs: { position: 'absolute' },
  clip: { overflow: 'hidden' },
  mascot: { position: 'absolute' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, paddingHorizontal: space.md },
  bubbleSlot: { flexShrink: 1, maxWidth: 270 },
  bubble: {
    backgroundColor: palette.ivory100,
    borderRadius: radius.lg,
    borderBottomLeftRadius: radius.xs,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    boxShadow: '0px 12px 28px rgba(0, 0, 0, 0.35)',
  },
  tail: {
    position: 'absolute',
    left: -6,
    bottom: 12,
    width: 12,
    height: 12,
    backgroundColor: palette.ivory100,
    transform: [{ rotate: '45deg' }],
  },
  chip: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    boxShadow: '0px 6px 14px rgba(0, 0, 0, 0.25)',
  },
  chipAccent: { borderColor: 'rgba(255, 148, 87, 0.5)', backgroundColor: 'rgba(255, 122, 47, 0.12)' },
  chipCode: { fontSize: 12, lineHeight: 16, color: '#D6E3FF' },
  chipLabel: { fontFamily: typography.caption.fontFamily, fontSize: 12, lineHeight: 16, color: palette.ivory100 },
  star: { position: 'absolute', width: 4, height: 4, borderRadius: 2, backgroundColor: palette.ivory100 },
});
