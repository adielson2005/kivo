import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { Text } from '@/components/ui/Text';
import { isPop, opText, outputs, pushed, type StackLevel } from '@/domain/games/stack';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, typography } from '@/theme/tokens';

/**
 * Pilha e Fila: uma lista de operações (pôr e tirar). A pessoa toca nos itens na ordem em que
 * saem. Pilha: sai o último que entrou. Fila: sai o primeiro.
 */
export default function StackGame() {
  const run = useGameRun<StackLevel>('stack', (l) => l.puzzles.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<StackLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const item = run.level.puzzles[run.index];
  const answer = outputs(item) ?? [];
  const items = pushed(item);
  const [picks, setPicks] = useState<string[]>([]);
  const [missed, setMissed] = useState(false);
  const [tries, setTries] = useState(0);
  const solved = picks.length === answer.length && !missed;
  const lines = item.ops.map((op) => opText(item.mode, op));

  const tap = (value: string) => {
    if (solved || missed || picks.includes(value)) return;
    const right = answer[picks.length] === value;
    if (!right) {
      if (tries === 0) run.answer(false);
      haptic.error();
      setMissed(true);
      setTries((t) => t + 1);
      run.miss();
      return;
    }
    haptic.tap();
    const next = [...picks, value];
    setPicks(next);
    if (next.length === answer.length) {
      if (tries === 0) run.answer(true);
      haptic.success();
      run.solve();
    }
  };

  const retry = () => {
    setMissed(false);
    setPicks([]);
  };

  const footer = solved ? (
    <SolvedPanel run={run} title={spoken.stack.right} body={item.explanation} />
  ) : missed ? (
    <MissPanel tries={tries} title={spoken.stack.wrong} body={spoken.stack.wrongBody} hint={item.hint} onRetry={retry} />
  ) : null;

  return (
    <GameScreen
      run={run}
      tip={spoken.stack.tip}
      footer={footer}
      unit="Desafio"
      summary={{
        title: 'Pilhas e filas dominadas!',
        body: 'Pilha: o último a entrar sai primeiro (desfazer, voltar do navegador). Fila: o primeiro a entrar sai primeiro (impressora, atendimento).',
      }}>
      <View style={styles.ask}>
        <Text variant="subheading" style={[styles.flex, read('subheading')]} accessibilityRole="header" testID="stack-mode">
          {item.mode === 'pilha' ? 'Pilha: sai o último que entrou' : 'Fila: sai o primeiro que entrou'}
        </Text>
        <ListenButton text={spoken.stack.question(item.mode, lines)} />
      </View>

      <View style={[styles.code, { backgroundColor: c.codeBg }]} accessibilityLabel="Operações, de cima para baixo">
        {item.ops.map((op, i) => (
          <Text key={i} style={[typography.codeSmall, { color: isPop(op) ? c.codeString : c.codeText }]}>
            {String(i + 1).padStart(2, '0')}  {lines[i]}
          </Text>
        ))}
      </View>

      <Text variant="callout" color="textMuted">
        Toque nos itens na ordem em que saem ({answer.length} saídas):
      </Text>
      <View style={styles.chips}>
        {items.map((value) => {
          const at = picks.indexOf(value);
          return (
            <Pressable
              key={value}
              testID={`stack-item-${value}`}
              accessibilityRole="button"
              accessibilityLabel={at >= 0 ? `${value}, saiu em ${at + 1}º` : `Item ${value}`}
              disabled={solved || missed || at >= 0}
              onPress={() => tap(value)}
              style={[styles.chip, { borderColor: at >= 0 ? c.success : c.border, backgroundColor: at >= 0 ? c.successSoft : c.surface }]}>
              <Text variant="heading">{value}</Text>
              {at >= 0 ? (
                <Text variant="caption" color={c.success}>
                  {at + 1}º
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  code: { borderRadius: radius.lg, padding: space.md, gap: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  chip: { minWidth: 64, minHeight: 64, borderWidth: 2, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', padding: space.sm },
});
