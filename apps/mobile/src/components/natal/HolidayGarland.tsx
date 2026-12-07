import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { useNatal } from './kit';

/**
 * Pisca-pisca de Natal: um fio com lampadinhas coloridas penduradas, para o topo
 * das telas principais na temporada. Puramente decorativo (sem acessibilidade,
 * não captura toques). Liga/desliga por `isHolidaySeason()` quem usa.
 */
export function HolidayGarland({ bulbs = 14 }: { bulbs?: number }) {
  const n = useNatal();
  const { c } = useTheme();
  const colors = [n.red, n.gold, n.green, n.blue, n.gold, n.red];
  return (
    <View
      style={styles.wrap}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <View style={[styles.wire, { backgroundColor: c.textSubtle }]} />
      <View style={styles.row}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 22, justifyContent: 'flex-start', marginBottom: -space.sm },
  wire: { position: 'absolute', left: 0, right: 0, top: 2, height: 2, borderRadius: 1, opacity: 0.6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.xs },
  slot: { alignItems: 'center' },
  cap: { width: 3, height: 4, borderRadius: 1 },
  bulb: { width: 9, height: 11, borderRadius: 5 },
});
