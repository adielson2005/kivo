import { ArrowDown, Check, X } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { type FlowLevel, type FlowNode, flowPath } from '@/domain/games/flow';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Siga o Fluxograma: um dado entra, e a pessoa percorre o desenho respondendo Sim ou Não em
 * cada losango (decisão). Caixas de ação só seguem a seta. Chegou ao fim certo, resolveu.
 */
export default function FlowGame() {
  const run = useGameRun<FlowLevel>('flow', (l) => l.charts.length);
  return <Round key={run.roundKey} run={run} />;
}

/** A próxima decisão a partir de `from` no caminho (ou o último bloco, o fim). */
const nextStop = (path: FlowNode[], from: number) => {
  for (let i = from; i < path.length; i++) if (path[i].kind === 'decision') return i;
  return path.length - 1;
};

function Block({ node, answer }: { node: FlowNode; answer?: boolean }) {
  const { c } = useTheme();
  const decision = node.kind === 'decision';
  const end = node.kind === 'end';
  return (
    <Animated.View entering={FadeInDown.duration(220)} style={styles.block}>
      <View
        style={[
          styles.box,
          decision && { borderStyle: 'dashed' },
          { borderColor: decision ? c.accent : end ? c.success : c.border, backgroundColor: end ? c.successSoft : c.surface },
        ]}>
        <Text variant="caption" color="textMuted">
          {decision ? 'Pergunta' : end ? 'Fim' : node.kind === 'start' ? 'Início' : 'Ação'}
        </Text>
        <Text variant="callout">{node.text}</Text>
        {answer !== undefined ? (
          <View style={styles.answer}>
            {answer ? <Check size={14} color={c.success} /> : <X size={14} color={c.danger} />}
            <Text variant="caption">{answer ? 'Sim' : 'Não'}</Text>
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
}

function Round({ run }: { run: GameRun<FlowLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const chart = run.level.charts[run.index];
  const path = flowPath(chart) ?? [];
  const [stop, setStop] = useState(() => nextStop(path, 0));
  const [missed, setMissed] = useState(false);
  const [tries, setTries] = useState(0);
  const current = path[stop];
  const solved = current?.kind === 'end';

  const reply = (yes: boolean) => {
    if (!current || solved || missed) return;
    const right = yes === current.answer;
    if (!right) {
      if (tries === 0) run.answer(false);
      haptic.error();
      setMissed(true);
      setTries((t) => t + 1);
      run.miss();
      return;
    }
    haptic.tap();
    const to = nextStop(path, stop + 1);
    setStop(to);
    if (path[to]?.kind === 'end') {
      if (tries === 0) run.answer(true);
      haptic.success();
      run.solve();
    }
  };

  const footer = solved ? (
    <SolvedPanel run={run} title={spoken.flow.right} body={chart.explanation} />
  ) : missed ? (
    <MissPanel tries={tries} title={spoken.flow.wrong} body={spoken.flow.wrongBody} hint={chart.hint} onRetry={() => setMissed(false)} />
  ) : current?.kind === 'decision' ? (
    <View style={styles.choices}>
      <Button label="Sim" icon={Check} onPress={() => reply(true)} testID="flow-yes" style={styles.flex} />
      <Button label="Não" icon={X} variant="outline" onPress={() => reply(false)} testID="flow-no" style={styles.flex} />
    </View>
  ) : null;

  return (
    <GameScreen
      run={run}
      tip={spoken.flow.tip}
      footer={footer}
      unit="Fluxograma"
      summary={{
        title: 'Fluxogramas na mão!',
        body: 'Losango é decisão, caixa é ação, seta que volta é repetição. Com isso, você lê qualquer algoritmo desenhado, e escreve o seu.',
      }}>
      <View style={[styles.input, { backgroundColor: c.accentSoft }]}>
        <Text variant="subheading" style={[styles.flex, read('subheading')]} accessibilityRole="header" testID="flow-input">
          {chart.input}
        </Text>
        <ListenButton text={spoken.flow.input(chart.input)} />
      </View>
      <View style={styles.path} testID="flow-path">
        {path.slice(0, stop + 1).map((node, i) => (
          <View key={`${node.id}-${i}`} style={styles.block}>
            {i > 0 ? <ArrowDown size={16} color={c.textMuted} /> : null}
            <Block node={node} answer={i < stop && node.kind === 'decision' ? node.answer : undefined} />
          </View>
        ))}
      </View>
      {current?.kind === 'decision' && !missed ? (
        <View style={styles.ask}>
          <Text variant="callout" color="textMuted" style={styles.flex}>
            {current.text}
          </Text>
          <ListenButton text={current.text} />
        </View>
      ) : null}
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  input: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md },
  path: { gap: space.xs, alignItems: 'stretch' },
  block: { alignItems: 'center', gap: space.xs, alignSelf: 'stretch' },
  box: { alignSelf: 'stretch', borderWidth: 2, borderRadius: radius.md, padding: space.md, gap: 2 },
  answer: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  choices: { flexDirection: 'row', gap: space.md },
});
