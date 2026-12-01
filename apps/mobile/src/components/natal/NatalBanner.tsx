import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { radius, space } from '@/theme/tokens';

import { SnowLayer, useNatal } from './kit';

/** Faixa do Especial de Natal no topo do hub de jogos. */
export function NatalBanner({ count }: { count: number }) {
  const n = useNatal();
  return (
    <View style={[styles.banner, { backgroundColor: n.night }]} accessibilityRole="header" testID="natal-banner">
      <SnowLayer color={n.snow} opacity={0.5} />
      <View style={styles.text}>
        <Text variant="eyebrow" color={n.gold}>
          Especial de Natal
        </Text>
        <Text variant="heading" color={n.onNight}>
          {`${count} jogos novos para pensar`}
        </Text>
        <Text variant="caption" color={n.onNight}>
          Laços, funções, listas, lógica e mais, com trenó, duendes e pisca-pisca.
        </Text>
      </View>
      <Svg width={86} height={96} viewBox="0 0 60 66" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Path d="M30 4 L46 26 H38 L52 46 H40 L56 60 H4 L20 46 H8 L22 26 H14 Z" fill={n.green} />
        <Rect x={26} y={60} width={8} height={6} fill={n.wood} />
        <Circle cx={30} cy={4} r={4} fill={n.gold} />
        <Circle cx={24} cy={30} r={2.6} fill={n.red} />
        <Circle cx={36} cy={40} r={2.6} fill={n.gold} />
        <Circle cx={20} cy={52} r={2.6} fill={n.blue} />
        <Circle cx={40} cy={54} r={2.6} fill={n.red} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg, overflow: 'hidden' },
  text: { flex: 1, gap: 2 },
});
