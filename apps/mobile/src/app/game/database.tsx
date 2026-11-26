import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Check, Play } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { CodeBlock } from '@/components/learning/CodeBlock';
import { FeedbackPanel } from '@/components/learning/Feedback';
import { GameIntro, GameTopBar } from '@/components/learning/GameParts';
import { LevelPicker } from '@/components/learning/LevelPicker';
import { ResultView } from '@/components/learning/ResultView';
import { ListenButton } from '@/components/learning/ListenButton';
import { MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { content } from '@/content/live';
import { checkRows, type RowsCheck, toggleRow } from '@/domain/games/database';
import { spoken, withXp } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { rewards } from '@/services/rewards';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { useTeaching } from '@/hooks/useTeaching';

type Phase = 'intro' | 'play' | 'summary';
const EMPTY: Record<string, unknown> = {};

/**
 * Banco de Dados: uma tabela pequena e uma consulta por vez. A pessoa toca nas linhas que a
 * consulta devolve e confere. Sem tempo; errou, vê quantas linhas faltam ou sobram e tenta de
 * novo (a partir do segundo erro, ganha uma dica).
 */
export default function DatabaseGame() {
  // As fases de quando a tela abriu: o catálogo pode mudar, a partida não.
  const [levels] = useState(() => content().levels.database);
  const { level: levelParam } = useLocalSearchParams<{ level?: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const { read } = useReading();
  const { hintAfter } = useTeaching();
  const completed = useProgress((s) => s.gameLevels.database ?? EMPTY);
  const initial = Math.max(0, levels.findIndex((l) => l.id === levelParam));

  const [levelIndex, setLevelIndex] = useState(initial);
  const [phase, setPhase] = useState<Phase>('intro');
  const [queryIndex, setQueryIndex] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [result, setResult] = useState<RowsCheck | null>(null);
  /** Erros na consulta atual (define quando mostrar a dica). */
  const [tries, setTries] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [gained, setGained] = useState(0);
  const [session, setSession] = useState({ xp: 0, levels: 0, mistakes: 0 });

  const level = levels[levelIndex];
  const query = level.queries[queryIndex];
  const lastQuery = queryIndex === level.queries.length - 1;
  const lastLevel = levelIndex === levels.length - 1;
  const answered = result?.correct === true;
  const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const resetQuery = () => {
    setSelected([]);
    setResult(null);
    setTries(0);
  };

  const startLevel = (i: number) => {
    setLevelIndex(i);
    setQueryIndex(0);
    resetQuery();
    setMistakes(0);
    setGained(0);
    setPhase('intro');
  };

  const pickRow = (id: string) => {
    if (answered) return;
    haptic.tap();
    setResult(null);
    setSelected((s) => toggleRow(s, id));
  };

  const confirm = () => {
    const check = checkRows(query, selected);
    setResult(check);
    // Só a primeira tentativa de cada consulta alimenta a revisão.
    if (tries === 0) rewards.answer(level.conceptId, check.correct);
    if (!check.correct) {
      haptic.error();
      setTries((t) => t + 1);
      setMistakes((m) => m + 1);
      return;
    }
    haptic.success();
    if (lastQuery) {
      const got = rewards.gameLevelCompleted('database', level.id, { base: level.xp, mistakes });
      setGained(got);
      setSession((s) => ({ xp: s.xp + got, levels: s.levels + 1, mistakes: s.mistakes + mistakes }));
    }
  };

  const nextQuery = () => {
    setQueryIndex((i) => i + 1);
    resetQuery();
  };

  if (phase === 'summary') {
    return (
      <Screen
        topBar={<GameTopBar title="Banco de Dados" onClose={exit} />}
        footer={
          <>
            <Button label="Ver termos de dados no dicionário" icon={ArrowRight} onPress={() => router.replace('/dictionary')} />
            <Button label="Voltar" variant="outline" onPress={exit} />
          </>
        }>
        <ResultView
          passed
          eyebrow="Banco de Dados"
          title="Consultas resolvidas!"
          body="Você filtrou tabelas com WHERE, comparou números, juntou condições com AND e OR e entendeu chaves e resultado vazio."
          xp={session.xp}
          stats={[
            { label: 'fases nesta sessão', value: String(session.levels) },
            { label: 'tentativas a mais', value: String(session.mistakes) },
          ]}
        />
      </Screen>
    );
  }

  const footer =
    phase === 'intro' ? (
      <Button label="Jogar" leadingIcon={Play} onPress={() => setPhase('play')} testID="db-start" />
    ) : answered ? (
      <FeedbackPanel
        testID="db-feedback"
        status="correct"
        title={lastQuery ? withXp(spoken.database.right, gained) : spoken.database.right}
        body={lastQuery ? `${query.explanation} ${level.success}` : query.explanation}
        actionLabel={!lastQuery ? 'Próxima consulta' : lastLevel ? 'Ver resultado' : 'Próxima fase'}
        onAction={() => (!lastQuery ? nextQuery() : lastLevel ? setPhase('summary') : startLevel(levelIndex + 1))}
      />
    ) : result ? (
      <FeedbackPanel
        testID="db-feedback"
        status={tries >= hintAfter ? 'hint' : 'incorrect'}
        title={tries >= hintAfter ? spoken.hint : spoken.database.wrong}
        body={tries >= hintAfter ? query.hint : spoken.database.wrongBody(result.missing.length, result.extra.length)}
        actionLabel="Tentar de novo"
        onAction={() => setResult(null)}
      />
    ) : (
      <Button
        label={selected.length === 0 ? 'Conferir: nenhuma linha' : `Conferir ${selected.length} ${selected.length === 1 ? 'linha' : 'linhas'}`}
        icon={Check}
        onPress={confirm}
        testID="db-check"
      />
    );

  return (
    <Screen topBar={<GameTopBar title="Banco de Dados" onClose={exit} />} footer={footer}>
      <LevelPicker levels={levels} current={levelIndex} completed={completed} onSelect={startLevel} />

      {phase === 'intro' ? (
        <GameIntro
          game="database"
          category="data"
          concept={level.concept}
          title={level.title}
          story={level.story}
          tip={spoken.database.tip}
        />
      ) : (
        <Animated.View key={`play-${level.id}-${query.id}`} entering={FadeInDown.duration(220)} style={styles.play}>
          <View style={styles.progress}>
            <View style={styles.flex}>
              <ProgressBar
                value={(queryIndex + (answered ? 1 : 0)) / level.queries.length}
                height={6}
                color={c.successFill}
                label="Consultas resolvidas"
              />
            </View>
            <Text variant="small" color="textMuted">
              Consulta {queryIndex + 1} de {level.queries.length}
            </Text>
          </View>

          <View style={styles.ask}>
            <Text variant="subheading" style={[styles.flex, read('subheading')]} accessibilityRole="header" testID="db-ask">
              {query.ask}
            </Text>
            <ListenButton text={spoken.database.query(query)} />
          </View>
          <CodeBlock lines={[query.sql]} lang="sql" />

          <View style={[styles.table, { borderColor: c.border }]} accessibilityLabel={`Tabela ${level.table.name}`}>
            <View style={[styles.row, styles.head, { backgroundColor: c.surfaceMuted, borderBottomColor: c.border }]}>
              <View style={styles.box} />
              {level.table.columns.map((col) => (
                <Text key={col} variant="small" color="textMuted" numberOfLines={1} style={styles.cell}>
                  {col}
                </Text>
              ))}
            </View>
            {level.table.rows.map((row, i) => {
              const on = selected.includes(row.id);
              const extra = !!result && !result.correct && result.extra.includes(row.id);
              const ok = answered && on;
              const label = level.table.columns.map((col, k) => `${col} ${row.cells[k]}`).join(', ');
              return (
                <Pressable
                  key={row.id}
                  testID={`db-row-${row.id}`}
                  accessibilityRole="checkbox"
                  accessibilityLabel={label}
                  accessibilityState={{ checked: on, disabled: answered }}
                  disabled={answered}
                  onPress={() => pickRow(row.id)}
                  style={(s) => [
                    styles.row,
                    i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
                    {
                      backgroundColor: ok
                        ? c.successSoft
                        : extra
                          ? c.dangerSoft
                          : on
                            ? c.primarySoft
                            : s.pressed || isHovered(s)
                              ? c.surfaceMuted
                              : c.surface,
                    },
                  ]}>
                  <View
                    style={[
                      styles.box,
                      styles.check,
                      {
                        borderColor: ok ? c.success : extra ? c.danger : on ? c.primary : c.borderStrong,
                        backgroundColor: ok ? c.success : extra ? c.danger : on ? c.primary : 'transparent',
                      },
                    ]}>
                    {on ? <Check size={14} color={c.onPrimary} strokeWidth={3} /> : null}
                  </View>
                  {row.cells.map((cell, k) => (
                    <Text key={k} variant="callout" numberOfLines={2} style={[styles.cell, read('callout')]}>
                      {cell}
                    </Text>
                  ))}
                </Pressable>
              );
            })}
          </View>

          {!result && tries === 0 && queryIndex === 0 ? (
            <MascotTip face="happy" text="Toque nas linhas que a consulta devolve. Se nenhuma passar no filtro, confira sem marcar nada." textStyle={read('callout')} />
          ) : null}
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  play: { gap: space.lg },
  progress: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  ask: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  table: { borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52, paddingHorizontal: space.md },
  head: { minHeight: 36, borderBottomWidth: StyleSheet.hairlineWidth },
  box: { width: 22 },
  check: { height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  cell: { flex: 1 },
});
