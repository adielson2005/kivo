import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';
import { motion, radius } from '@/theme/tokens';

type BarProps = {
  /** 0..1 */
  value: number;
  color?: string;
  track?: string;
  height?: number;
  label: string;
};

/** Barra de progresso acessível (anuncia porcentagem). */
export function ProgressBar({ value, color, track, height = 8, label }: BarProps) {
  const { c } = useTheme();
  const clamped = Math.max(0, Math.min(1, value));
  const width = useSharedValue(clamped);

  useEffect(() => {
    width.value = withTiming(clamped, { duration: motion.slow });
  }, [clamped, width]);

  const fill = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={[styles.track, { height, backgroundColor: track ?? c.track, borderRadius: height }]}>
      <Animated.View
        style={[styles.fill, { backgroundColor: color ?? c.successFill, borderRadius: height }, fill]}
      />
    </View>
  );
}

type RingProps = {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  label: string;
  children?: React.ReactNode;
};

/** Anel de progresso para níveis e missões. */
export function ProgressRing({ value, size = 56, stroke = 6, color, track, label, children }: RingProps) {
  const { c } = useTheme();
  const clamped = Math.max(0, Math.min(1, value));
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Gira o SVG inteiro para o arco começar no topo (funciona igual na web e no nativo). */}
      <Svg width={size} height={size} style={[StyleSheet.absoluteFill, styles.ringStart]}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track ?? c.track} strokeWidth={stroke} fill="none" />
        {clamped > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color ?? c.successFill}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={circumference * (1 - clamped)}
          />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}

/** Pontos de etapa (onboarding, passos de aula curtos). */
export function StepDots({ total, current, label }: { total: number; current: number; label: string }) {
  const { c } = useTheme();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 1, max: total, now: current + 1 }}
      style={styles.dots}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={{
            height: 6,
            width: i === current ? 22 : 6,
            borderRadius: radius.full,
            backgroundColor: i === current ? c.accent : i < current ? c.text : c.borderStrong,
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  ringStart: { transform: [{ rotate: '-90deg' }] },
  track: { width: '100%', overflow: 'hidden' },
  fill: { height: '100%' },
  dots: { flexDirection: 'row', gap: 6, alignItems: 'center' },
});
