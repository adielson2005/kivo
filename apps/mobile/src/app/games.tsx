import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GameArt } from '@/components/art/GameArt';
import { GameTile } from '@/components/learning/GameTile';
import { NatalBanner } from '@/components/natal/NatalBanner';
import { FilterBar } from '@/components/ui/Choice';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Section, Tag } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { type GameId, games } from '@/content/games';
import { levelsOf, useContent } from '@/content/live';
import { useLayout } from '@/hooks/useLayout';
import { isHolidaySeason } from '@/lib/season';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

type Filter = 'all' | 'natal' | 'logic' | 'code' | 'computer' | 'review';

/** Que tipo de treino cada jogo é (o filtro do topo). */
const kindOf: Partial<Record<GameId, Exclude<Filter, 'all' | 'natal'>>> = {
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

  // Especial de Natal: só dentro da temporada (01/12 até o fim de 01/01). Depois, some.
  const holiday = isHolidaySeason();
  const available = games.filter((g) => g.status === 'available' && (holiday || !g.season));
  const upcoming = games.filter((g) => g.status !== 'available');
  const natal = holiday ? available.filter((g) => g.season === 'natal') : [];
  const adventures = natal.filter((g) => g.adventure);
  // Os jogos de Natal têm a sua própria seção (e o seu filtro); os outros filtros são os de sempre.
  const shown =
    filter === 'natal' ? natal : available.filter((g) => !g.season && (filter === 'all' || kindOf[g.id] === filter));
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

      <FilterBar
        label="Tipo de jogo"
        value={filter}
        onChange={(v) => setFilter(v as Filter)}
        wrap={wide}
        options={[
          { value: 'all', label: 'Todos' },
          ...(holiday ? [{ value: 'natal', label: 'Natal' }] : []),
          { value: 'logic', label: 'Lógica' },
          { value: 'code', label: 'Código' },
          { value: 'computer', label: 'Sistemas' },
          { value: 'review', label: 'Revisão' },
        ]}
      />

      {holiday && (filter === 'all' || filter === 'natal') ? <NatalBanner count={natal.length} /> : null}
      {filter === 'all' && adventures.length ? (
        <Section title="Aventuras de Natal">
          <Text variant="caption" color="textMuted">
            Histórias com começo, meio e fim, batalhas e um chefe no final. O Kivo é o herói.
          </Text>
          <View style={[styles.grid, wide && styles.gridWide]} testID="games-adventures">
            {adventures.map((g) => (
              <View key={g.id} style={wide ? styles.cellWide : null}>
                <GameTile game={g} />
              </View>
            ))}
          </View>
        </Section>
      ) : null}
      {holiday && filter === 'all' ? (
        <Section title="Especial de Natal">
          <View style={[styles.grid, wide && styles.gridWide]} testID="games-natal">
            {natal
              .filter((g) => !g.adventure)
              .map((g) => (
                <View key={g.id} style={wide ? styles.cellWide : null}>
                  <GameTile game={g} layout="row" />
                </View>
              ))}
          </View>
        </Section>
      ) : null}

      {filter === 'all' ? <Text variant="heading">Todos os jogos</Text> : null}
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
