import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, useShuffledOptions, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { OptionCard } from '@/components/ui/Choice';
import { Text } from '@/components/ui/Text';
import { type PatternLevel } from '@/domain/games/pattern';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Qual Vem Depois?: uma sequência e a pergunta de sempre. Descobrir a regra que leva de um
 * item ao próximo é o mesmo raciocínio de escrever um laço. Errou, a opção fica marcada.
 */
export default function PatternGame() {
  const run = useGameRun<PatternLevel>('pattern', (l) => l.questions.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<PatternLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const q = useShuffledOptions(run.level.questions[run.index]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const solved = chosen === q.correct;

  const pick = (id: string) => {
    if (solved || wrong.includes(id)) return;
    const right = id === q.correct;
    if (wrong.length === 0) run.answer(right);
    setChosen(id);
    if (right) {
      haptic.success();
      run.solve();
    } else {
      haptic.error();
      setWrong((w) => [...w, id]);
      run.miss();
    }
  };

  const footer = solved ? (
    <SolvedPanel run={run} title={spoken.pattern.right} body={q.explanation} />
  ) : chosen !== null ? (
    <MissPanel tries={wrong.length} title={spoken.pattern.wrong} body={spoken.pattern.wrongBody} hint={q.hint} onRetry={() => setChosen(null)} />
  ) : null;

  return (
    <GameScreen
      run={run}
      tip={spoken.pattern.tip}
      footer={footer}
      unit="Sequência"
      summary={{
        title: 'Você enxerga padrões!',
        body: 'Achar a regra que se repete é o primeiro passo para automatizar: quem vê o padrão consegue escrever o laço que o produz.',
      }}>
      <View style={styles.seq} accessibilityLabel={`Sequência: ${q.sequence.join(', ')}, e depois?`} testID="pattern-sequence">
        {q.sequence.map((item, i) => (
          <View key={i} style={[styles.cell, { borderColor: c.border, backgroundColor: c.surface }]}>
            <Text variant="subheading">{item}</Text>
          </View>
        ))}
        <View
          style={[
            styles.cell,
            { borderColor: solved ? c.success : c.accent, backgroundColor: solved ? c.successSoft : c.accentSoft, borderStyle: solved ? 'solid' : 'dashed' },
          ]}>
          <Text variant="subheading">{solved ? q.options.find((o) => o.id === q.correct)?.text : '?'}</Text>
        </View>
      </View>

      <View style={styles.ask}>
        <Text variant="subheading" style={[styles.flex, read('subheading')]} accessibilityRole="header">
          O que vem depois?
        </Text>
        <ListenButton text={spoken.pattern.question(q)} />
      </View>

      <View style={styles.options}>
        {q.options.map((o) => (
          <OptionCard
            key={o.id}
            testID={`pattern-option-${o.id}`}
            title={o.text}
            selected={chosen === o.id}
            disabled={solved || wrong.includes(o.id)}
            textStyle={read('subheading')}
            result={solved && o.id === q.correct ? 'correct' : wrong.includes(o.id) ? 'wrong' : undefined}
            onPress={() => pick(o.id)}
          />
        ))}
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  seq: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  cell: { minWidth: 52, height: 52, paddingHorizontal: space.sm, borderRadius: radius.md, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  ask: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  options: { gap: space.md },
});
