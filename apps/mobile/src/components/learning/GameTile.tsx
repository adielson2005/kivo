import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { GameArt } from '@/components/art/GameArt';
import { ProgressBar } from '@/components/ui/Progress';
import { Text } from '@/components/ui/Text';
import type { GameInfo } from '@/content/games';
import { levelsOf, useContent } from '@/content/live';
import { isHovered } from '@/lib/interaction';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Props = {
  game: GameInfo;
  width?: number;
  /** card: ilustração em cima (carrossel). row: ilustração ao lado (coluna lateral do desktop). */
  layout?: 'card' | 'row';
};

/** Cartão de jogo: a ilustração explica a mecânica; a barra mostra fases vencidas. */
export function GameTile({ game, width, layout = 'card' }: Props) {
  const router = useRouter();
  const { c } = useTheme();
  const done = useProgress((s) => Object.keys(s.gameLevels[game.id] ?? {}).length);
  const total = levelsOf(useContent(), game.id)?.length ?? 0;
  const row = layout === 'row';

  const progress = (
    <View style={styles.progress}>
      <View style={styles.flex}>
        <ProgressBar value={total ? done / total : 0} height={4} color={c.text} track={c.track} label={`${done} de ${total} fases`} />
      </View>
      <Text variant="small" color="textMuted">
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
        { backgroundColor: c.surface, borderColor: s.pressed || isHovered(s) ? c.borderStrong : c.border },
      ]}>
      <View style={[styles.art, row && styles.artRow, { backgroundColor: c.surfaceMuted }]}>
        <GameArt game={game.id} width={row ? 88 : width ? width - space.lg * 4 : 200} />
      </View>
      <View style={[styles.text, row && styles.flex]}>
        <Text variant="subheading">{game.title}</Text>
        <Text variant="caption" color="textMuted" numberOfLines={2}>
          {game.pitch}
        </Text>
        {row ? <View style={styles.rowProgress}>{progress}</View> : null}
      </View>
      {row ? null : progress}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: radius.lg, borderWidth: 1, padding: space.lg, gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowProgress: { marginTop: space.sm },
  art: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, paddingVertical: space.md },
  artRow: { width: 112, alignSelf: 'stretch', paddingVertical: space.sm },
  text: { gap: 2 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
});
