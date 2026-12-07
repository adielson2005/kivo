import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { type NatalColors, useNatal } from './kit';

/** Enfeite que pode pendurar no pisca-pisca — um por aba, para cada tela ter sua surpresa. */
export type Charm = 'bauble' | 'holly' | 'candycane' | 'star' | 'bells';

const INK = '#20315A';
const CHARM_W = 38;
const CHARM_H = Math.round((CHARM_W * 104) / 72);

/**
 * Pingente natalino desenhado, pendurado na ponta direita do fio (viewBox 0 0 72 104,
 * fio no topo em x=36). Puramente decorativo. Cada aba escolhe um `variant` diferente.
 */
function HolidayCharm({ variant }: { variant: Charm }) {
  const n = useNatal();
  return (
    <Svg width={CHARM_W} height={CHARM_H} viewBox="0 0 72 104" pointerEvents="none">
      {charm(variant, n)}
    </Svg>
  );
}

function hangString(toY: number, n: NatalColors) {
  return <Line x1={36} y1={0} x2={36} y2={toY} stroke={n.goldDeep} strokeWidth={1.8} strokeLinecap="round" />;
}

function charm(variant: Charm, n: NatalColors) {
  switch (variant) {
    case 'bauble':
      return (
        <G>
          {hangString(16, n)}
          <Rect x={32} y={14} width={8} height={7} rx={1.6} fill={n.gold} stroke={INK} strokeWidth={1} />
          <Ellipse cx={36} cy={13} rx={4.4} ry={3} fill="none" stroke={n.goldDeep} strokeWidth={1.8} />
          <G stroke={INK} strokeWidth={1.4} strokeLinejoin="round">
            <Circle cx={36} cy={50} r={22} fill={n.red} />
            <Path d="M36 28 a22 22 0 0 0 -21 15" fill="none" stroke={n.snow} strokeWidth={3} strokeLinecap="round" opacity={0.55} />
            <Path d="M22 60 q14 10 28 0" fill="none" stroke={n.redDeep} strokeWidth={2.4} strokeLinecap="round" />
          </G>
        </G>
      );
    case 'holly':
      return (
        <G>
          {hangString(18, n)}
          <G stroke={n.greenDeep} strokeWidth={1.3} strokeLinejoin="round">
            <Path d="M36 20 C 20 18 10 30 14 46 C 26 44 34 36 36 22 Z" fill={n.green} />
            <Path d="M36 20 C 52 18 62 30 58 46 C 46 44 38 36 36 22 Z" fill={n.green} />
            <Path d="M36 24 C 30 34 26 52 36 66 C 46 52 42 34 36 24 Z" fill={n.green} />
          </G>
          <G stroke={n.redDeep} strokeWidth={1}>
            <Circle cx={31} cy={58} r={6} fill={n.red} />
            <Circle cx={42} cy={60} r={6} fill={n.red} />
            <Circle cx={36} cy={68} r={6} fill={n.red} />
          </G>
        </G>
      );
    case 'candycane':
      return (
        <G>
          {hangString(12, n)}
          <Path d="M26 92 L26 40 A12 12 0 0 1 50 40" fill="none" stroke={n.snow} strokeWidth={15} strokeLinecap="round" />
          <Path
            d="M26 84 l9 -4 M26 70 l9 -4 M26 56 l9 -4 M27 44 l7 -5 M40 33 l6 4 M49 38 l4 6"
            fill="none"
            stroke={n.red}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <Path d="M26 92 L26 40 A12 12 0 0 1 50 40" fill="none" stroke={INK} strokeWidth={1.1} strokeLinecap="round" opacity={0.3} />
        </G>
      );
    case 'star':
      return (
        <G>
          {hangString(20, n)}
          <Path
            d="M36 22 L43 42 L64 42 L47 55 L53 76 L36 63 L19 76 L25 55 L8 42 L29 42 Z"
            fill={n.gold}
            stroke={n.goldDeep}
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
          <Circle cx={36} cy={48} r={4} fill={n.snow} opacity={0.6} />
          <Circle cx={60} cy={24} r={2.4} fill={n.gold} />
          <Circle cx={13} cy={66} r={2} fill={n.gold} />
        </G>
      );
    case 'bells':
      return (
        <G>
          {hangString(10, n)}
          <G stroke={n.redDeep} strokeWidth={1.2} strokeLinejoin="round">
            <Path d="M36 18 C 30 12 21 14 25 23 C 29 28 36 25 36 20 Z" fill={n.red} />
            <Path d="M36 18 C 42 12 51 14 47 23 C 43 28 36 25 36 20 Z" fill={n.red} />
          </G>
          <G stroke={n.goldDeep} strokeWidth={1.3} strokeLinejoin="round">
            <Path d="M26 32 C 14 37 13 58 9 66 C 24 73 48 73 63 66 C 59 58 58 37 46 32 C 44 28 28 28 26 32 Z" fill={n.gold} />
            <Circle cx={36} cy={70} r={5} fill={n.goldDeep} stroke="none" />
          </G>
          <Circle cx={36} cy={22} r={3.4} fill={n.gold} stroke={n.goldDeep} strokeWidth={1.2} />
        </G>
      );
  }
}

/**
 * Pisca-pisca de Natal: um fio com lampadinhas coloridas penduradas, para o topo
 * das telas principais na temporada. Com `charm`, um enfeite temático pende na ponta
 * direita, dando a cada aba uma decoração própria. Puramente decorativo (sem
 * acessibilidade, não captura toques). Liga/desliga por `isHolidaySeason()` quem usa.
 */
export function HolidayGarland({ bulbs = 14, charm }: { bulbs?: number; charm?: Charm }) {
  const n = useNatal();
  const { c } = useTheme();
  const colors = [n.red, n.gold, n.green, n.blue, n.gold, n.red];
  return (
    <View
      style={[styles.wrap, charm ? styles.wrapCharm : null]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <View style={[styles.wire, { backgroundColor: c.textSubtle }]} />
      <View style={[styles.row, charm ? styles.rowCharm : null]}>
        {Array.from({ length: bulbs }).map((_, i) => {
          const color = colors[i % colors.length];
          const down = i % 2 === 0;
          return (
            <View key={i} style={styles.slot}>
              <View style={[styles.cap, { backgroundColor: c.textSubtle }]} />
              <View
                style={[
                  styles.bulb,
                  {
                    backgroundColor: color,
                    boxShadow: `0 0 6px ${color}`,
                    marginTop: down ? 0 : -3,
                  },
                ]}
              />
            </View>
          );
        })}
      </View>
      {charm ? (
        <View style={styles.charm}>
          <HolidayCharm variant={charm} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 22, justifyContent: 'flex-start', marginBottom: -space.sm },
  // Com pingente, o fio reserva altura para o enfeite pendurar sem invadir o título.
  wrapCharm: { height: CHARM_H + 2, marginBottom: 0 },
  wire: { position: 'absolute', left: 0, right: 0, top: 2, height: 2, borderRadius: 1, opacity: 0.6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.xs },
  // Abre espaço à direita para o pingente, sem sobrepor as lampadinhas.
  rowCharm: { paddingRight: CHARM_W + space.md },
  slot: { alignItems: 'center' },
  cap: { width: 3, height: 4, borderRadius: 1 },
  bulb: { width: 9, height: 11, borderRadius: 5 },
  charm: { position: 'absolute', top: 0, right: space.md },
});
