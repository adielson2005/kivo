/**
 * Peças visuais do Especial de Natal: as cores da temporada, a cena de fundo com neve e
 * pequenos desenhos (presente, lâmpada, floco) usados pelos jogos.
 */
import { Minus, Plus } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export type NatalColors = {
  red: string;
  redDeep: string;
  green: string;
  greenDeep: string;
  gold: string;
  goldDeep: string;
  blue: string;
  snow: string;
  sky: string;
  night: string;
  wood: string;
  /** Texto sobre a cena noturna. */
  onNight: string;
};

const NATAL: Record<'light' | 'dark', NatalColors> = {
  light: {
    red: '#D62839',
    redDeep: '#9E1B2B',
    green: '#1F8A4C',
    greenDeep: '#146236',
    gold: '#F2B33D',
    goldDeep: '#B07A12',
    blue: '#2F6FD6',
    snow: '#FFFFFF',
    sky: '#EAF2FB',
    night: '#1B2A4A',
    wood: '#8B5A3C',
    onNight: '#F4F7FC',
  },
  dark: {
    red: '#FF5A67',
    redDeep: '#C23142',
    green: '#39B36A',
    greenDeep: '#1E7A45',
    gold: '#FFC857',
    goldDeep: '#D29A2A',
    blue: '#6EA0FF',
    snow: '#F2F6FB',
    sky: '#14213A',
    night: '#0B1426',
    wood: '#A9724E',
    onNight: '#F4F7FC',
  },
};

export function useNatal(): NatalColors {
  const { scheme } = useTheme();
  return NATAL[scheme];
}

/** Cores das lâmpadas, lãs e presentes, por nome. */
export function namedColor(n: NatalColors, name: string): string {
  switch (name) {
    case 'vermelho':
    case 'V':
      return n.red;
    case 'verde':
    case 'G':
      return n.green;
    case 'dourado':
    case 'D':
      return n.gold;
    case 'azul':
    case 'A':
      return n.blue;
    case 'preto':
    case 'P':
      return '#2A2A33';
    default:
      return '#FFFFFF';
  }
}

/** Floquinhos espalhados (posições fixas: a cena não muda a cada render). */
const FLAKES = [
  [8, 12, 1.6],
  [24, 30, 1.1],
  [40, 8, 1.3],
  [58, 22, 1.7],
  [72, 10, 1.2],
  [88, 28, 1.5],
  [14, 48, 1.2],
  [94, 52, 1.3],
  [50, 40, 1],
  [32, 58, 1.4],
  [66, 62, 1.1],
  [80, 80, 1.6],
  [6, 84, 1.3],
  [44, 88, 1.2],
] as const;

/** Neve caindo, para o fundo das cenas (viewBox 0 0 100 100, esticado). */
export function SnowLayer({ color, opacity = 0.7 }: { color: string; opacity?: number }) {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
      {FLAKES.map(([x, y, r], i) => (
        <Circle key={i} cx={x} cy={y} r={r * 0.6} fill={color} opacity={opacity} />
      ))}
    </Svg>
  );
}

/** Caixa de cena com céu noturno e neve: o palco dos jogos. */
export function NatalStage({ children, label, testID }: { children: ReactNode; label?: string; testID?: string }) {
  const n = useNatal();
  return (
    <View style={[styles.stage, { backgroundColor: n.night }]} accessibilityLabel={label} testID={testID}>
      <SnowLayer color={n.snow} opacity={0.35} />
      {children}
    </View>
  );
}

/** Caixa de presente desenhada (para a esteira e o saco). */
export function GiftBox({
  color,
  ribbon,
  size = 48,
  fragile = false,
}: {
  color: string;
  ribbon: string;
  size?: number;
  fragile?: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Rect x={6} y={16} width={36} height={28} rx={4} fill={color} />
      <Rect x={3} y={10} width={42} height={10} rx={3} fill={color} />
      <Rect x={3} y={10} width={42} height={10} rx={3} fill="#000" opacity={0.12} />
      <Rect x={21} y={10} width={6} height={34} fill={ribbon} />
      <Path d="M24 10 C 16 2, 8 6, 14 10 Z M24 10 C 32 2, 40 6, 34 10 Z" fill={ribbon} />
      {fragile ? (
        <G>
          <Rect x={8} y={26} width={11} height={11} rx={2} fill="#FFFFFF" opacity={0.9} />
          <Path
            d="M10.5 28 H16.5 L15.5 32 Q13.5 34 11.5 32 Z M13.5 33 V35.5 M11.5 35.5 H15.5"
            stroke="#D62839"
            strokeWidth={1.2}
            fill="none"
          />
        </G>
      ) : null}
    </Svg>
  );
}

/** Lâmpada de pisca-pisca. */
export function Bulb({ color, on, size = 26 }: { color: string; on: boolean; size?: number }) {
  return (
    <Svg width={size} height={size * 1.3} viewBox="0 0 20 26">
      {on ? <Circle cx={10} cy={15} r={10} fill={color} opacity={0.28} /> : null}
      <Rect x={7} y={1} width={6} height={5} rx={1.5} fill="#8C8C8C" />
      <Path d="M10 5 C 4 9, 4 20, 10 23 C 16 20, 16 9, 10 5 Z" fill={color} opacity={on ? 1 : 0.28} />
      {on ? <Circle cx={8} cy={12} r={1.6} fill="#FFFFFF" opacity={0.7} /> : null}
    </Svg>
  );
}

/** − valor + compacto. */
export function Stepper({
  value,
  min,
  max,
  onChange,
  label,
  testID,
  disabled = false,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  label: string;
  testID?: string;
  disabled?: boolean;
}) {
  const { c } = useTheme();
  const set = (v: number) => {
    if (disabled || v < min || v > max) return;
    haptic.tap();
    onChange(v);
  };
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Menos: ${label}`}
        disabled={disabled || value <= min}
        onPress={() => set(value - 1)}
        hitSlop={6}
        testID={testID ? `${testID}-minus` : undefined}
        style={[
          styles.stepBtn,
          {
            backgroundColor: c.surfaceMuted,
            opacity: disabled || value <= min ? 0.4 : 1,
          },
        ]}>
        <Minus size={14} color={c.text} />
      </Pressable>
      <Text variant="bodyStrong" style={styles.stepValue} accessibilityLabel={`${label}: ${value}`} testID={testID}>
        {value}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Mais: ${label}`}
        disabled={disabled || value >= max}
        onPress={() => set(value + 1)}
        hitSlop={6}
        testID={testID ? `${testID}-plus` : undefined}
        style={[
          styles.stepBtn,
          {
            backgroundColor: c.surfaceMuted,
            opacity: disabled || value >= max ? 0.4 : 1,
          },
        ]}>
        <Plus size={14} color={c.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    padding: space.md,
    gap: space.sm,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: { minWidth: 22, textAlign: 'center' },
});
