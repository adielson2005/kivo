import { Sparkles, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CodeBlock } from '@/components/learning/CodeBlock';
import { GameScreen, MissPanel, SolvedPanel, useGameRun, useShuffledOptions, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { OptionCard } from '@/components/ui/Choice';
import { Text } from '@/components/ui/Text';
import type { AiReviewLevel } from '@/domain/games/aiReview';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Desafio de IA: um pedido, a resposta de uma IA e uma pergunta de revisor. Ensina a
 * desconfiar com método (fatos, contas, código), a conferir se o pedido foi seguido, a pedir
 * melhor e a não entregar dados pessoais.
 */
export default function AiReviewGame() {
  const run = useGameRun<AiReviewLevel>('ai-review', (l) => l.cases.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<AiReviewLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const item = useShuffledOptions(run.level.cases[run.index]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const solved = chosen === item.correct;

  const pick = (id: string) => {
    if (solved || wrong.includes(id)) return;
    const right = id === item.correct;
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
    <SolvedPanel run={run} title={spoken.aiReview.right} body={item.explanation} />
  ) : chosen !== null ? (
    <MissPanel tries={wrong.length} title={spoken.aiReview.wrong} body={spoken.aiReview.wrongBody} hint={item.hint} onRetry={() => setChosen(null)} />
  ) : null;

  return (
    <GameScreen
      run={run}
      tip={spoken.aiReview.tip}
      footer={footer}
      unit="Caso"
      summary={{
        title: 'Revisor de IA!',
        body: 'Conferir fatos, ver se o pedido foi seguido, pedir com clareza e proteger dados: é assim que se usa IA com responsabilidade.',
      }}>
      <View style={styles.chat} testID="ai-chat">
        <View style={styles.rowMine}>
          <View style={[styles.bubble, styles.mine, { backgroundColor: c.primarySoft }]}>
            <Text variant="small" color="textMuted">
              Pedido
            </Text>
            <Text variant="body" style={read('body')}>
              {item.prompt}
            </Text>
          </View>
          <View style={[styles.avatar, { backgroundColor: c.surfaceMuted }]}>
            <UserRound size={16} color={c.text} />
          </View>
        </View>
        <View style={styles.rowAi}>
          <View style={[styles.avatar, { backgroundColor: c.text }]}>
            <Sparkles size={16} color={c.bg} />
          </View>
          <View style={[styles.bubble, styles.ai, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text variant="small" color="textMuted">
              Resposta da IA
            </Text>
            <Text variant="body" style={read('body')} testID="ai-reply">
              {item.reply}
            </Text>
            {item.code?.length ? <CodeBlock lines={item.code} lang="python" /> : null}
          </View>
        </View>
      </View>

      <View style={styles.ask}>
        <Text variant="subheading" style={[styles.flex, read('subheading')]} accessibilityRole="header" testID="ai-ask">
          {item.ask}
        </Text>
        <ListenButton text={spoken.aiReview.question(item)} />
      </View>

      <View style={styles.options}>
        {item.options.map((o) => (
          <OptionCard
            key={o.id}
            testID={`ai-option-${o.id}`}
            title={o.text}
            selected={chosen === o.id}
            disabled={solved || wrong.includes(o.id)}
            textStyle={read('body')}
            result={solved && o.id === item.correct ? 'correct' : wrong.includes(o.id) ? 'wrong' : undefined}
            onPress={() => pick(o.id)}
          />
        ))}
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chat: { gap: space.md },
  rowMine: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'flex-end', gap: space.sm },
  rowAi: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  bubble: { maxWidth: '85%', flexShrink: 1, padding: space.md, gap: space.xs, borderRadius: radius.lg },
  mine: { borderBottomRightRadius: radius.xs },
  ai: { borderWidth: 1, borderBottomLeftRadius: radius.xs },
  avatar: { width: 30, height: 30, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  ask: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  options: { gap: space.md },
});
