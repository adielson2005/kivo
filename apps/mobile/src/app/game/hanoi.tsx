import { RotateCcw } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { GameScreen, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { canMove, type HanoiLevel, minMoves, move, solved as isSolved, startPegs, top } from '@/domain/games/hanoi';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const PEG_NAMES = ['Início', 'Meio', 'Destino'];
const DISC_COLORS = ['#F5A524', '#E5484D', '#3E63DD', '#30A46C', '#8E4EC6', '#12A594'];

/**
 * Torre de Hanói: a torre inteira vai da primeira à última haste, um disco por vez, nunca um
 * maior sobre um menor. O mínimo é 2ⁿ − 1 movimentos; cada movimento além disso conta como
 * tentativa a mais. Ensina a dividir um problema grande no mesmo problema, menor.
 */
export default function HanoiGame() {
  const run = useGameRun<HanoiLevel>('hanoi', () => 1);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<HanoiLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const { discs } = run.level;
  const best = minMoves(discs);
  const [pegs, setPegs] = useState(() => startPegs(discs));
  const [held, setHeld] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const done = isSolved(pegs, discs);

  const tap = (i: number) => {
    if (done) return;
    if (held === null) {
      if (pegs[i].length === 0) return;
      haptic.tap();
      setNote(null);
      return setHeld(i);
    }
    if (held === i) {
      haptic.tap();
      return setHeld(null);
    }
    if (!canMove(pegs, held, i)) {
      haptic.error();
      setNote(spoken.hanoi.illegal);
      return setHeld(null);
    }
    const next = move(pegs, held, i);
    const count = moves + 1;
    setPegs(next);
    setMoves(count);
    setHeld(null);
    if (!isSolved(next, discs)) return haptic.tap();
    haptic.success();
    run.answer(count === best);
    run.solve(count - best);
  };

  const restart = () => {
    haptic.tap();
    setPegs(startPegs(discs));
    setHeld(null);
    setMoves(0);
    setNote(null);
  };

  const footer = done ? (
    <SolvedPanel
      run={run}
      title={spoken.hanoi.right}
      body={moves === best ? `Em ${moves} movimentos, o mínimo possível.` : `Em ${moves} movimentos; o mínimo é ${best}.`}
    />
  ) : (
    <Button label="Recomeçar a torre" variant="outline" leadingIcon={RotateCcw} onPress={restart} disabled={moves === 0} testID="hanoi-reset" />
  );

  const widest = 100;
  const narrowest = 34;
  const width = (size: number) => narrowest + ((widest - narrowest) * (size - 1)) / Math.max(1, discs - 1);
  return (
    <GameScreen
      run={run}
      tip={spoken.hanoi.tip}
      footer={footer}
      summary={{
        title: 'Torres no lugar!',
        body: 'Para mover n discos, você move n − 1 para o meio, o maior para o destino, e os n − 1 por cima. Resolver um problema usando o mesmo problema, menor, é a recursão.',
      }}>
      <View style={styles.head}>
        <Text variant="callout" style={[styles.flex, read('callout')]}>
          Leve os {discs} discos para a haste Destino.
        </Text>
        <Text variant="small" color="textMuted" testID="hanoi-count">
          Movimentos: {moves} · mínimo {best}
        </Text>
      </View>

      <View style={styles.pegs}>
        {pegs.map((peg, i) => {
          const picked = held === i;
          return (
            <Pressable
              key={i}
              testID={`hanoi-peg-${i}`}
              accessibilityRole="button"
              accessibilityLabel={`Haste ${PEG_NAMES[i]}: ${peg.length === 0 ? 'vazia' : `${peg.length} ${peg.length === 1 ? 'disco' : 'discos'}, o de cima tem tamanho ${top(peg)}`}${picked ? ', disco na mão' : ''}`}
              accessibilityState={{ selected: picked, disabled: done }}
              onPress={() => tap(i)}
              style={[styles.peg, { borderColor: picked ? c.accent : c.border, backgroundColor: picked ? c.accentSoft : c.surface }]}>
              <View style={styles.stack}>
                <View style={[styles.pole, { backgroundColor: c.borderStrong }]} />
                {peg.map((size, k) => {
                  const lifted = picked && k === peg.length - 1;
                  return (
                    <View
                      key={size}
                      style={[
                        styles.disc,
                        { width: `${width(size)}%` as const, backgroundColor: DISC_COLORS[(size - 1) % DISC_COLORS.length] },
                        lifted && styles.lifted,
                      ]}
                    />
                  );
                })}
              </View>
              <View style={[styles.base, { backgroundColor: c.borderStrong }]} />
              <Text variant="small" color={i === 2 ? 'text' : 'textMuted'}>
                {PEG_NAMES[i]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {note ? (
        <Text variant="callout" color="danger" style={read('callout')} accessibilityLiveRegion="polite" testID="hanoi-note">
          {note}
        </Text>
      ) : held !== null ? (
        <Text variant="callout" color="textMuted" style={read('callout')}>
          Agora toque na haste onde quer soltar o disco.
        </Text>
      ) : null}
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  pegs: { flexDirection: 'row', gap: space.xs },
  peg: { flex: 1, alignItems: 'center', gap: space.xs, paddingTop: space.md, paddingBottom: space.sm, borderRadius: radius.md, borderWidth: 1.5 },
  stack: { width: '100%', height: 150, justifyContent: 'flex-start', alignItems: 'center', flexDirection: 'column-reverse', gap: 3 },
  pole: { position: 'absolute', bottom: 0, left: '50%', marginLeft: -3, width: 6, height: '100%', borderRadius: 3 },
  disc: { height: 18, borderRadius: 6 },
  lifted: { transform: [{ translateY: -12 }] },
  base: { width: '86%', height: 4, borderRadius: 2 },
});
