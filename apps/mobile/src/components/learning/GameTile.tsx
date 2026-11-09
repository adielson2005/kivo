import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { GameArt } from '@/components/art/GameArt';
import { ProgressBar } from '@/components/ui/Progress';
import { Text } from '@/components/ui/Text';
import { algorithmLevels } from '@/content/algorithmLevels';
import { bugHuntLevels } from '@/content/bugHuntLevels';
import { completeCodeLevels } from '@/content/completeCodeLevels';
import type { GameInfo } from '@/content/games';
import { lightningRounds } from '@/content/lightningRounds';
import { memoryLevels } from '@/content/memoryLevels';
import { isHovered } from '@/lib/interaction';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const totalLevels: Partial<Record<string, number>> = {
  algorithm: algorithmLevels.length,
  'bug-hunt': bugHuntLevels.length,
  'complete-code': completeCodeLevels.length,
  memory: memoryLevels.length,
  lightning: lightningRounds.length,
};

type Props = {
  game: GameInfo;
  width?: number;
  /** card: ilustração em cima (carrossel). row: ilustração ao lado (coluna lateral do desktop). */
  layout?: 'card' | 'row';
};

/** Cartão de jogo: a ilustração explica a mecânica; a barra mostra fases vencidas. */
export function GameTile({ game, width, layout = 'card' }: Props) {
  const router = useRouter();
  const { tone } = useTheme();
  const t = tone(game.category);
  const done = useProgress((s) => Object.keys(s.gameLevels[game.id] ?? {}).length);
  const total = totalLevels[game.id] ?? 0;
  const row = layout === 'row';

  const progress = (
    <View style={styles.progress}>
      <View style={styles.flex}>
        <ProgressBar value={total ? done / total : 0} height={6} color={t.fg} track="rgba(0,0,0,0.08)" label={`${done} de ${total} fases`} />
      </View>
      <Text variant="small" color={t.ink}>
        {done}/{total}
      </Text>
    </View>
  );

  return (
    <Pressable
      testID={`game-tile-${game.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${game.title}. ${game.pitch}. ${done} de ${total} fases concluídas.`}
      onPress={() => game.href && router.push(game.href)}
      style={(s) => [
        styles.tile,
        row && styles.row,
        width ? { width } : null,
        { backgroundColor: t.soft, transform: [{ scale: s.pressed ? 0.98 : isHovered(s) ? 1.015 : 1 }] },
      ]}>
      <View style={styles.art}>
        <GameArt game={game.id} width={row ? 112 : width ? width - space.lg * 2 : 220} />
      </View>
      <View style={[styles.text, row && styles.flex]}>
        <Text variant="subheading" color={t.ink}>
          {game.title}
        </Text>
        <Text variant="caption" color={t.ink} style={styles.pitch} numberOfLines={2}>
          {game.pitch}
        </Text>
        {row ? <View style={styles.rowProgress}>{progress}</View> : null}
      </View>
      {row ? null : progress}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: radius.lg, padding: space.lg, gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowProgress: { marginTop: space.sm },
  art: { alignItems: 'center' },
  text: { gap: 2 },
  pitch: { opacity: 0.85 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
});
