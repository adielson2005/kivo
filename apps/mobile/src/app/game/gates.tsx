import { Check, Lightbulb } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { evaluate, exprText, type GatesLevel, valuesText } from '@/domain/games/gates';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Portas Lógicas: uma expressão com E, OU, NÃO e XOR liga a lâmpada de saída. A pessoa
 * acerta os interruptores e confere; a saída só aparece ao conferir, para pensar antes.
 */
export default function GatesGame() {
  const run = useGameRun<GatesLevel>('gates', (l) => l.puzzles.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<GatesLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const puzzle = run.level.puzzles[run.index];
  const [values, setValues] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<'right' | 'wrong' | null>(null);
  const [tries, setTries] = useState(0);
  const solved = result === 'right';
  const out = evaluate(puzzle.expr, values);

  const flip = (name: string) => {
    if (solved) return;
    haptic.tap();
    setResult(null);
    setValues((v) => ({ ...v, [name]: !v[name] }));
  };

  const confirm = () => {
    const right = out === puzzle.want;
    if (tries === 0) run.answer(right);
    setResult(right ? 'right' : 'wrong');
    if (right) {
      haptic.success();
      run.solve();
    } else {
      haptic.error();
      setTries((t) => t + 1);
      run.miss();
    }
  };

  const shown = result !== null;
  const lampOn = shown && out;
  const footer = solved ? (
    <SolvedPanel run={run} title={spoken.gates.right} body={spoken.gates.solved(valuesText(puzzle.inputs, values), puzzle.explanation)} />
  ) : result === 'wrong' ? (
    <MissPanel
      tries={tries}
      title={spoken.gates.wrong}
      body={spoken.gates.wrongBody(valuesText(puzzle.inputs, values), out)}
      hint={puzzle.hint}
      onRetry={() => setResult(null)}
    />
  ) : (
    <Button label="Conferir" icon={Check} onPress={confirm} testID="gates-check" />
  );

  return (
    <GameScreen
      run={run}
      tip={spoken.gates.tip}
      footer={footer}
      summary={{
        title: 'Você pensa como um circuito!',
        body: 'E, OU, NÃO e XOR são as peças de todo processador. Com elas o computador decide tudo, de um if até uma soma.',
      }}>
      <View style={[styles.goal, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.flex}>
          <Text variant="callout" color="textMuted" style={read('callout')}>
            {puzzle.want ? 'Acenda a lâmpada' : 'Deixe a lâmpada apagada'}
          </Text>
          <Text variant="code" style={styles.expr} testID="gates-expr">
            {exprText(puzzle.expr)}
          </Text>
        </View>
        <ListenButton text={spoken.gates.goal(puzzle)} />
      </View>

      <View style={styles.board}>
        <View style={styles.switches}>
          {puzzle.inputs.map((name) => {
            const on = !!values[name];
            return (
              <Pressable
                key={name}
                testID={`gates-input-${name}`}
                accessibilityRole="switch"
                accessibilityLabel={`Interruptor ${name}`}
                accessibilityState={{ checked: on, disabled: solved }}
                disabled={solved}
                onPress={() => flip(name)}
                style={(s) => [
                  styles.switch,
                  { borderColor: on ? c.accent : c.borderStrong, backgroundColor: on ? c.accentSoft : c.surface },
                  (s.pressed || isHovered(s)) && !solved && { opacity: 0.85 },
                ]}>
                <Text variant="bodyStrong">{name}</Text>
                <View style={[styles.track, { backgroundColor: on ? c.accent : c.surfaceMuted }]}>
                  <View style={[styles.knob, { backgroundColor: c.surface, alignSelf: on ? 'flex-end' : 'flex-start' }]} />
                </View>
                <Text variant="small" color="textMuted">
                  {on ? '1 (ligado)' : '0 (desligado)'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View
          style={[styles.lamp, { borderColor: lampOn ? c.accent : c.borderStrong, backgroundColor: lampOn ? c.accentSoft : c.surface }]}
          accessible
          accessibilityLabel={shown ? `Saída ${out ? 'acesa, 1' : 'apagada, 0'}` : 'Saída: toque em Conferir para ver'}
          testID="gates-output">
          <Lightbulb size={34} color={lampOn ? c.accent : c.textSubtle} strokeWidth={lampOn ? 2.4 : 1.8} />
          <Text variant="small" color="textMuted">
            {shown ? `Saída ${out ? 1 : 0}` : 'Saída ?'}
          </Text>
        </View>
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg, borderWidth: 1 },
  expr: { fontSize: 20, lineHeight: 28 },
  board: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  switches: { flex: 1, gap: space.sm },
  switch: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 2 },
  track: { width: 44, height: 26, borderRadius: 13, padding: 3, justifyContent: 'center' },
  knob: { width: 20, height: 20, borderRadius: 10 },
  lamp: { width: 96, alignItems: 'center', gap: space.xs, paddingVertical: space.lg, borderRadius: radius.lg, borderWidth: 2 },
});
