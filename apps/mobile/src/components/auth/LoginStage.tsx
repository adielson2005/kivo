import { useEffect } from 'react';
import { StyleSheet, Text as RNText, View, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Mascot } from '@/components/mascot/Mascot';
import { Text } from '@/components/ui/Text';
import type { LoginMood } from '@/domain/loginMascot';
import { useTheme } from '@/theme/ThemeProvider';
import { palette, radius, space, typography } from '@/theme/tokens';

/** Testes: sem laços infinitos (ver jest.setup.js). */
const STATIC = (globalThis as { __KIVO_STATIC_MASCOT__?: boolean }).__KIVO_STATIC_MASCOT__ === true;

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
 * Palco da tela de entrada, na identidade da marca: fundo marinho com brilho azul,
 * grade de pontos, órbitas tracejadas com o ponto laranja girando em volta do mascote
 * e trechos de código flutuando. O mascote reage ao formulário e fala num balão.
 * Tudo para com "reduzir movimento".
 */
export function LoginStage({ mood, mascotSize, height, compact = false }: Props) {
  const { reduceMotion } = useTheme();
  const live = !reduceMotion && !STATIC;
  const orbit = mascotSize * 1.22;

  const chips: Chip[] = compact
    ? [
        { text: '</>', at: { left: '4%', top: '8%' }, delay: 0 },
        { text: 'if', at: { right: '6%', top: '6%' }, delay: 500, accent: true },
        { text: '{ }', at: { right: '10%', bottom: '6%' }, delay: 900 },
      ]
    : [
        { text: '</>', at: { left: '3%', top: '7%' }, delay: 0 },
        { text: 'if', at: { right: '8%', top: '5%' }, delay: 500, accent: true },
        { text: '{ }', at: { left: '6%', bottom: '8%' }, delay: 1200 },
        { text: 'print()', at: { right: '4%', bottom: '7%' }, delay: 800 },
        { text: '01', at: { left: '42%', top: '2%' }, delay: 300 },
      ];

  return (
    <View style={[styles.stage, height ? { height } : styles.fill]}>
      {/* Grade de pontos (decorativa) */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Svg width="100%" height="100%">
          <Defs>
            <Pattern id="kivo-dots" width={22} height={22} patternUnits="userSpaceOnUse">
              <Circle cx={2} cy={2} r={1.1} fill={palette.ivory100} opacity={0.12} />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#kivo-dots)" />
        </Svg>
        {chips.map((chip) => (
          <FloatChip key={chip.text} chip={chip} live={live} />
        ))}
        <Twinkle style={{ left: '22%', top: '18%' }} live={live} delay={0} />
        <Twinkle style={{ right: '28%', top: '30%' }} live={live} delay={700} />
        <Twinkle style={{ left: '12%', bottom: '24%' }} live={live} delay={1400} />
      </View>

      <View style={styles.row}>
        <View style={[styles.orbit, { width: orbit, height: orbit }]}>
          <Glow size={orbit * 1.7} />
          <Ring size={orbit * 1.5} live={live} duration={42000} reverse dots={[{ angle: 200, r: 3.5, color: palette.blue400 }]} opacity={0.1} />
          <Ring
            size={orbit * 1.08}
            live={live}
            duration={24000}
            dots={[
              { angle: 0, r: 6, color: palette.orange500, halo: true },
              { angle: 180, r: 3.5, color: palette.blue400 },
            ]}
            opacity={0.22}
          />
          {/* Troca de pose com um fade curto; o mascote continua tocável (pula e sorri). */}
          <Animated.View key={mood.pose} entering={FadeIn.duration(220)}>
            <Mascot
              pose={mood.pose}
              face={mood.face}
              peek={mood.peek}
              size={mascotSize}
              animate={false}
              label={`Mascote da Kivo Lab: ${mood.line}`}
            />
          </Animated.View>
        </View>

        <View style={styles.bubbleSlot}>
          <Animated.View
            key={mood.line}
            entering={FadeIn.duration(240)}
            style={styles.bubble}
            accessibilityLiveRegion="polite"
            testID="login-mascot-line">
            <View style={styles.tail} />
            <Text variant={compact ? 'caption' : 'callout'} color={palette.graphite900}>
              {mood.line}
            </Text>
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

// ── Peças do cenário ────────────────────────────────────────────────

function Glow({ size }: { size: number }) {
  return (
    <View pointerEvents="none" style={[styles.center, { width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id="kivo-glow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={palette.blue500} stopOpacity={0.55} />
            <Stop offset="0.55" stopColor={palette.blue500} stopOpacity={0.14} />
            <Stop offset="1" stopColor={palette.blue500} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#kivo-glow)" />
      </Svg>
    </View>
  );
}

type Dot = { angle: number; r: number; color: string; halo?: boolean };

/** Órbita tracejada que gira devagar; os pontos giram junto (o laranja é o "você está aqui"). */
function Ring({ size, live, duration, reverse = false, dots, opacity }: { size: number; live: boolean; duration: number; reverse?: boolean; dots: Dot[]; opacity: number }) {
  const turn = useSharedValue(0.08);
  useEffect(() => {
    cancelAnimation(turn);
    if (!live) return;
    turn.value = 0;
    turn.value = withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(turn);
  }, [live, duration, turn]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${(reverse ? -1 : 1) * turn.value * 360}deg` }] }));
  const c = size / 2;
  const rr = c - 8;
  return (
    <Animated.View pointerEvents="none" style={[styles.center, { width: size, height: size, marginLeft: -c, marginTop: -c }, spin]}>
      <Svg width={size} height={size}>
        <Circle cx={c} cy={c} r={rr} fill="none" stroke={palette.ivory100} strokeOpacity={opacity} strokeWidth={2} strokeDasharray="2 9" strokeLinecap="round" />
        {dots.map((d) => {
          const a = (d.angle * Math.PI) / 180;
          const x = c + rr * Math.cos(a);
          const y = c + rr * Math.sin(a);
          return (
            <G key={d.angle}>
              {d.halo ? <Circle cx={x} cy={y} r={d.r * 2.2} fill={d.color} opacity={0.22} /> : null}
              <Circle cx={x} cy={y} r={d.r} fill={d.color} />
            </G>
          );
        })}
      </Svg>
    </Animated.View>
  );
}

type Chip = { text: string; at: ViewStyle; delay: number; accent?: boolean };

/** Trecho de código flutuando (sobe e desce devagar). */
function FloatChip({ chip, live }: { chip: Chip; live: boolean }) {
  const f = useSharedValue(0.5);
  useEffect(() => {
    cancelAnimation(f);
    if (!live) return;
    f.value = 0;
    f.value = withDelay(chip.delay, withRepeat(withTiming(1, { duration: 2600 + chip.delay, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(f);
  }, [live, chip.delay, f]);
  const float = useAnimatedStyle(() => ({ transform: [{ translateY: (f.value * 2 - 1) * 5 }, { rotate: chip.accent ? '-6deg' : '4deg' }] }));
  return (
    <Animated.View style={[styles.chip, chip.at, chip.accent ? styles.chipAccent : null, float]}>
      <RNText style={[typography.code, styles.chipText, { color: chip.accent ? palette.orange400 : '#D6E3FF' }]}>{chip.text}</RNText>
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
    o.value = withDelay(delay, withRepeat(withTiming(0.9, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(o);
  }, [live, delay, o]);
  const fade = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[styles.star, style, fade]} />;
}

const styles = StyleSheet.create({
  stage: { width: '100%', justifyContent: 'center' },
  fill: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, paddingHorizontal: space.md },
  orbit: { alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', left: '50%', top: '50%' },
  bubbleSlot: { flexShrink: 1, maxWidth: 280 },
  bubble: {
    backgroundColor: palette.ivory100,
    borderRadius: radius.lg,
    borderBottomLeftRadius: radius.xs,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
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
    paddingHorizontal: space.md,
    paddingVertical: 5,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(127, 162, 255, 0.35)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  chipAccent: { borderColor: 'rgba(255, 122, 47, 0.5)', backgroundColor: 'rgba(255, 122, 47, 0.08)' },
  chipText: { fontSize: 12, lineHeight: 16 },
  star: { position: 'absolute', width: 4, height: 4, borderRadius: 2, backgroundColor: palette.ivory100 },
});
