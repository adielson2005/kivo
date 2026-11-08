import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { GameArt } from '@/components/art/GameArt';
import { ProgressBar } from '@/components/ui/Progress';
import { Text } from '@/components/ui/Text';
import { algorithmLevels } from '@/content/algorithmLevels';
import { bugHuntLevels } from '@/content/bugHuntLevels';
import type { GameInfo } from '@/content/games';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const totalLevels: Partial<Record<string, number>> = {
  algorithm: algorithmLevels.length,
  'bug-hunt': bugHuntLevels.length,
};

/** Cartão de jogo: a ilustração explica a mecânica; a barra mostra fases vencidas. */
export function GameTile({ game, width }: { game: GameInfo; width?: number }) {
  const router = useRouter();
  const { tone } = useTheme();
  const t = tone(game.category);
  const done = useProgress((s) => Object.keys(s.gameLevels[game.id] ?? {}).length);
  const total = totalLevels[game.id] ?? 0;

  return (
    <Pressable
      testID={`game-tile-${game.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${game.title}. ${game.pitch}. ${done} de ${total} fases concluídas.`}
      onPress={() => game.href && router.push(game.href)}
      style={({ pressed }) => [styles.tile, width ? { width } : null, { backgroundColor: t.soft, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
      <View style={styles.art}>
        <GameArt game={game.id} width={width ? width - space.lg * 2 : 220} />
      </View>
      <View style={styles.text}>
        <Text variant="subheading" color={t.ink}>
          {game.title}
        </Text>
        <Text variant="caption" color={t.ink} style={styles.pitch} numberOfLines={2}>
          {game.pitch}
        </Text>
      </View>
      <View style={styles.progress}>
        <View style={styles.flex}>
          <ProgressBar value={total ? done / total : 0} height={6} color={t.fg} track="rgba(0,0,0,0.08)" label={`${done} de ${total} fases`} />
        </View>
        <Text variant="small" color={t.ink}>
          {done}/{total}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: radius.lg, padding: space.lg, gap: space.md },
  art: { alignItems: 'center' },
  text: { gap: 2 },
  pitch: { opacity: 0.85 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
});
