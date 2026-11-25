import { ArrowUpDown, RotateCcw } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { GameScreen, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { inversions, isSorted, type SortLevel, swapAt } from '@/domain/games/sort';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Ordene a Fila: números em barras, de cima para baixo. Entre cada dois vizinhos há um botão
 * de troca. Ordenar trocando só vizinhos é o bubble sort; o mínimo de trocas é o número de
 * pares fora de ordem, e cada troca além disso conta como tentativa a mais.
 */
export default function SortGame() {
  const run = useGameRun<SortLevel>('sort', (l) => l.rounds.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<SortLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const round = run.level.rounds[run.item];
  const best = inversions(round.values);
  const top = Math.max(...round.values);
  const [values, setValues] = useState(round.values);
  const [swaps, setSwaps] = useState(0);
  const done = isSorted(values);

  const swap = (i: number) => {
    if (done) return;
    const next = swapAt(values, i);
    const count = swaps + 1;
    setValues(next);
    setSwaps(count);
    if (!isSorted(next)) return haptic.tap();
    haptic.success();
    run.answer(count === best);
    run.solve(count - best);
  };

  const restart = () => {
    haptic.tap();
    setValues(round.values);
    setSwaps(0);
  };

  const footer = done ? (
    <SolvedPanel
      run={run}
      title={spoken.sort.right}
      body={`${swaps === best ? `Em ${swaps} trocas, o mínimo possível.` : `Em ${swaps} trocas; dava em ${best}.`} ${round.explanation}`}
    />
  ) : (
    <Button label="Recomeçar a fila" variant="outline" leadingIcon={RotateCcw} onPress={restart} disabled={swaps === 0} testID="sort-reset" />
  );

  return (
    <GameScreen
      run={run}
      tip={spoken.sort.tip}
      footer={footer}
      unit="Fila"
      summary={{
        title: 'Tudo em ordem!',
        body: 'Trocar vizinhos até não sobrar par fora de ordem é o bubble sort. É o jeito mais simples de ordenar, e o primeiro que todo programador aprende.',
      }}>
      <View style={styles.head}>
        <Text variant="callout" style={[styles.flex, read('callout')]}>
          Do menor (em cima) para o maior (embaixo).
        </Text>
        <Text variant="small" color="textMuted" testID="sort-count">
          Trocas: {swaps} · mínimo {best}
        </Text>
      </View>

      <View accessibilityLabel={`Fila: ${values.join(', ')}`}>
        {values.map((v, i) => (
          <View key={v}>
            <View style={[styles.item, { borderColor: done ? c.success : c.border, backgroundColor: c.surface }]}>
              <Text variant="subheading" style={styles.number} testID={`sort-value-${i}`}>
                {v}
              </Text>
              <View style={[styles.rail, { backgroundColor: c.surfaceMuted }]}>
                <View style={[styles.bar, { width: `${(v / top) * 100}%` as const, backgroundColor: done ? c.successFill : c.accent }]} />
              </View>
            </View>
            {i < values.length - 1 ? (
              <View style={styles.gap}>
                <Pressable
                  testID={`sort-swap-${i}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Trocar ${v} e ${values[i + 1]}`}
                  disabled={done}
                  onPress={() => swap(i)}
                  hitSlop={6}
                  style={(s) => [
                    styles.swap,
                    { backgroundColor: c.surface, borderColor: c.borderStrong },
                    (s.pressed || isHovered(s)) && !done && { backgroundColor: c.surfacePressed },
                    done && { opacity: 0.4 },
                  ]}>
                  <ArrowUpDown size={16} color={c.text} />
                </Pressable>
              </View>
            ) : null}
          </View>
        ))}
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.sm, borderRadius: radius.md, borderWidth: 1 },
  number: { width: 32, textAlign: 'right' },
  rail: { flex: 1, height: 14, borderRadius: 7, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 7 },
  gap: { height: 34, alignItems: 'center', justifyContent: 'center' },
  swap: { width: 44, height: 30, borderRadius: radius.full, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
