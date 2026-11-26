import { Check, Search, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { Text } from '@/components/ui/Text';
import type { DetectiveLevel } from '@/domain/games/detective';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, typography } from '@/theme/tokens';

/**
 * Detetive Digital: um registro (log) de sistema e uma pergunta. A pessoa lê e toca na linha
 * que é a pista. É o primeiro passo de quem investiga falhas e ataques: ler com atenção o que
 * o sistema anotou.
 */
export default function DetectiveGame() {
  const run = useGameRun<DetectiveLevel>('detective', (l) => l.cases.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<DetectiveLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const item = run.level.cases[run.index];
  const [chosen, setChosen] = useState<number | null>(null);
  const [wrong, setWrong] = useState<number[]>([]);
  const solved = chosen === item.line;

  const pick = (i: number) => {
    if (solved || wrong.includes(i)) return;
    const right = i === item.line;
    if (wrong.length === 0) run.answer(right);
    setChosen(i);
    if (right) {
      haptic.success();
      run.solve();
    } else {
      haptic.error();
      setWrong((w) => [...w, i]);
      run.miss();
    }
  };

  const footer = solved ? (
    <SolvedPanel run={run} title={spoken.detective.right} body={item.explanation} />
  ) : chosen !== null ? (
    <MissPanel tries={wrong.length} title={spoken.detective.wrong} body={spoken.detective.wrongBody} hint={item.hint} onRetry={() => setChosen(null)} />
  ) : null;

  return (
    <GameScreen
      run={run}
      tip={spoken.detective.tip}
      footer={footer}
      unit="Caso"
      summary={{
        title: 'Caso encerrado!',
        body: 'Quem cuida de sistemas e de segurança passa boa parte do dia lendo logs: horário, quem fez, o que aconteceu. Você acabou de fazer o mesmo.',
      }}>
      <View style={styles.ask}>
        <Search size={22} color={c.accent} />
        <Text variant="subheading" style={[styles.flex, read('subheading')]} accessibilityRole="header" testID="detective-ask">
          {item.ask}
        </Text>
        <ListenButton text={spoken.detective.question(item)} />
      </View>

      <View style={[styles.log, { backgroundColor: c.codeBg }]} accessibilityLabel="Registro do sistema">
        {item.log.map((line, i) => {
          const ok = solved && i === item.line;
          const bad = wrong.includes(i);
          return (
            <Pressable
              key={i}
              testID={`detective-line-${i}`}
              accessibilityRole="button"
              accessibilityLabel={`Linha ${i + 1}: ${line}${ok ? ', a pista' : bad ? ', não é esta' : ''}`}
              disabled={solved || bad}
              onPress={() => pick(i)}
              style={({ pressed }) => [
                styles.line,
                ok && { backgroundColor: c.codeLineOk },
                bad && { backgroundColor: c.codeLineError },
                pressed && !ok && !bad && { backgroundColor: c.codeLineHighlight },
              ]}>
              <RNText style={[typography.codeSmall, styles.no, { color: c.codeLineNo }]}>{String(i + 1).padStart(2, '0')}</RNText>
              <RNText style={[typography.codeSmall, styles.text, { color: c.codeText }]}>{line}</RNText>
              {ok ? <Check size={14} color={c.codeString} /> : bad ? <X size={14} color={c.danger} /> : null}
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
  log: { borderRadius: radius.lg, paddingVertical: space.sm, overflow: 'hidden' },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, paddingHorizontal: space.md, paddingVertical: 7 },
  no: { width: 20 },
  text: { flex: 1 },
});
