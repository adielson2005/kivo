import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GameArt } from '@/components/art/GameArt';
import { GameTile } from '@/components/learning/GameTile';
import { Segmented } from '@/components/ui/Choice';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Section, Tag } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { type GameId, games } from '@/content/games';
import { levelsOf, useContent } from '@/content/live';
import { useLayout } from '@/hooks/useLayout';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

type Filter = 'all' | 'logic' | 'code' | 'computer' | 'review';

/** Que tipo de treino cada jogo é (o filtro do topo). */
const kindOf: Partial<Record<GameId, Exclude<Filter, 'all'>>> = {
  algorithm: 'logic',
  robot: 'logic',
  gates: 'logic',
  guess: 'logic',
  sort: 'logic',
  pattern: 'logic',
  hanoi: 'logic',
  'bug-hunt': 'code',
  'complete-code': 'code',
  trace: 'code',
  database: 'computer',
  binary: 'computer',
  graph: 'computer',
  cipher: 'computer',
  detective: 'computer',
  rgb: 'computer',
  network: 'computer',
  'ui-builder': 'code',
  'ai-review': 'computer',
  password: 'computer',
  phishing: 'computer',
  stack: 'logic',
  flow: 'logic',
  pixels: 'computer',
  terminal: 'computer',
  types: 'code',
  bst: 'logic',
  states: 'logic',
  memory: 'review',
  lightning: 'review',
};

/**
 * Todos os jogos num lugar só. Fica fora da barra de navegação (abre por Aprender e pelo
 * Início) para a barra continuar com cinco itens.
 */
export default function GamesScreen() {
  const { c } = useTheme();
  const { wide } = useLayout();
  const all = useContent();
  const done = useProgress((s) => s.gameLevels);
  const [filter, setFilter] = useState<Filter>('all');

  const available = games.filter((g) => g.status === 'available');
  const upcoming = games.filter((g) => g.status !== 'available');
  const shown = available.filter((g) => filter === 'all' || kindOf[g.id] === filter);
  const total = available.reduce((sum, g) => sum + (levelsOf(all, g.id)?.length ?? 0), 0);
  const finished = available.reduce((sum, g) => {
    const ids = new Set((levelsOf(all, g.id) ?? []).map((l) => l.id));
    return sum + Object.keys(done[g.id] ?? {}).filter((id) => ids.has(id)).length;
  }, 0);

  return (
    <Screen topBar={<TopBar title="Jogos" fallbackHref="/learn" width="wide" />} width="wide" gap={space['2xl']}>
      <View style={styles.head}>
        <Text variant="callout" color="textMuted">
          {available.length} jogos para praticar no seu ritmo. Cada fase vencida conta XP.
        </Text>
        <View style={styles.progress}>
          <View style={styles.flex}>
            <ProgressBar value={total ? finished / total : 0} height={6} color={c.successFill} label="Fases concluídas em todos os jogos" />
          </View>
          <Text variant="small" color="textMuted" testID="games-progress">
            {finished} de {total} fases
          </Text>
        </View>
      </View>

      <Segmented<Filter>
        label="Tipo de jogo"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'Todos' },
          { value: 'logic', label: 'Lógica' },
          { value: 'code', label: 'Código' },
          { value: 'computer', label: 'Sistemas' },
          { value: 'review', label: 'Revisão' },
        ]}
      />

      <View style={[styles.grid, wide && styles.gridWide]}>
        {shown.map((g) => (
          <View key={g.id} style={wide ? styles.cellWide : null}>
            <GameTile game={g} layout="row" />
          </View>
        ))}
      </View>

      {filter === 'all' && upcoming.length > 0 ? (
        <Section title="Em breve">
          <View>
            {upcoming.map((g) => (
              <View
                key={g.id}
                accessible
                accessibilityLabel={`${g.title}, em desenvolvimento. ${g.pitch}`}
                style={[styles.upcoming, { borderColor: c.border }]}>
                <GameArt game={g.id} width={64} muted />
                <View style={styles.flex}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {g.title}
                  </Text>
                  <Text variant="small" color="textMuted" numberOfLines={2}>
                    {g.pitch}
                  </Text>
                </View>
                <Tag label="Em breve" bg={c.surfaceMuted} fg={c.textMuted} />
              </View>
            ))}
          </View>
        </Section>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { gap: space.md },
  progress: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  grid: { gap: space.md },
  gridWide: { flexDirection: 'row', flexWrap: 'wrap' },
  cellWide: { flexBasis: '48%', flexGrow: 1 },
  upcoming: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
