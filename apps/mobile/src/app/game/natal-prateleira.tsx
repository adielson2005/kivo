import { CheckCheck, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CodeBlock } from '@/components/learning/CodeBlock';
import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { NatalStage, useNatal } from '@/components/natal/kit';
import { ToyIcon } from '@/components/natal/ToyIcon';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { finalShelf, isToy, MAX_SHELF, type ShelfLevel, TOY_NAMES } from '@/domain/games/natal/prateleira';
import { spoken } from '@/domain/spoken';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const toyName = (t: string) => (isToy(t) ? TOY_NAMES[t] : t);

/**
 * Prateleira de Brinquedos: a pessoa lê o programa da lista e arruma a prateleira tocando nos
 * brinquedos da caixa, na ordem. Cada lugar mostra a posição (0, 1, 2…), como no Python.
 */
export default function PrateleiraGame() {
  const run = useGameRun<ShelfLevel>('natal-prateleira', (l) => l.programs.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<ShelfLevel> }) {
  const { c } = useTheme();
  const n = useNatal();
  const p = run.level.programs[run.index];
  const answer = finalShelf(p.lines);
  const [shelf, setShelf] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [tries, setTries] = useState(0);
  const right = shelf.length === answer.length && shelf.every((x, i) => x === answer[i]);
  const solved = checked && right;
  const t = spoken.natal.prateleira;

  const put = (toy: string) => {
    if (checked || shelf.length >= MAX_SHELF) return;
    haptic.tap();
    setShelf((s) => [...s, toy]);
  };
  const take = (i: number) => {
    if (checked) return;
    haptic.tap();
    setShelf((s) => s.filter((_, k) => k !== i));
  };
  const check = () => {
    if (tries === 0) run.answer(right);
    setChecked(true);
    if (right) {
      haptic.success();
      run.solve();
    } else {
      haptic.error();
      setTries((x) => x + 1);
      run.miss();
    }
  };

  const footer = solved ? (
    <SolvedPanel run={run} title={t.right} body={p.explanation} />
  ) : checked ? (
    <MissPanel tries={tries} title={t.wrong} body={t.wrongBody} hint={p.hint} onRetry={() => setChecked(false)} />
  ) : (
    <Button
      label="Conferir a prateleira"
      leadingIcon={CheckCheck}
      onPress={check}
      disabled={shelf.length === 0}
      testID="prateleira-check"
    />
  );

  return (
    <GameScreen
      run={run}
      tip={t.tip}
      footer={footer}
      unit="Programa"
      summary={{
        title: 'Organizador da oficina!',
        body: 'Listas guardam coisas em ordem, e quase todo programa usa uma: a fila de músicas, o carrinho de compras, as mensagens de uma conversa.',
      }}>
      <View style={styles.head}>
        <Text variant="bodyStrong" style={styles.flex}>
          O programa
        </Text>
        <ListenButton text={p.lines.join('. ')} />
      </View>
      <CodeBlock lines={p.lines} lang="python" testID="prateleira-code" />

      <NatalStage label={`Prateleira com ${shelf.length} brinquedos`}>
        <View style={styles.shelfHead}>
          <Text variant="caption" color={n.onNight} style={styles.flex}>
            Prateleira (lista final)
          </Text>
          {shelf.length > 0 && !checked ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Esvaziar a prateleira"
              onPress={() => setShelf([])}
              hitSlop={8}
              testID="prateleira-clear">
              <Trash2 size={18} color={n.onNight} />
            </Pressable>
          ) : null}
        </View>
        <View style={styles.slots}>
          {Array.from({ length: Math.max(shelf.length + (checked ? 0 : 1), 3) }, (_, i) => {
            const toy = shelf[i];
            const bad = checked && !right && toy !== answer[i];
            return (
              <View key={i} style={styles.slotCol}>
                <Pressable
                  testID={`prateleira-slot-${i}`}
                  accessibilityRole="button"
                  accessibilityLabel={toy ? `Posição ${i}: ${toyName(toy)}. Toque para tirar` : `Posição ${i}: vazia`}
                  disabled={!toy || checked}
                  onPress={() => take(i)}
                  style={[
                    styles.slot,
                    {
                      borderColor: bad ? n.gold : n.snow,
                      borderStyle: toy ? 'solid' : 'dashed',
                      backgroundColor: toy ? n.snow : 'transparent',
                    },
                  ]}>
                  {toy ? <ToyIcon toy={toy} size={38} /> : null}
                </Pressable>
                <Text variant="small" color={n.onNight}>{`[${i}]`}</Text>
              </View>
            );
          })}
        </View>
        <View style={[styles.board, { backgroundColor: n.wood }]} />
      </NatalStage>

      <Text variant="small" color="textMuted">
        Caixa de brinquedos
      </Text>
      <View style={styles.box}>
        {p.box.map((toy) => (
          <Pressable
            key={toy}
            testID={`prateleira-toy-${toy}`}
            accessibilityRole="button"
            accessibilityLabel={`Pôr ${toyName(toy)} na prateleira`}
            disabled={checked || shelf.length >= MAX_SHELF}
            onPress={() => put(toy)}
            style={(s) => [
              styles.toy,
              {
                borderColor: c.borderStrong,
                backgroundColor: s.pressed || isHovered(s) ? c.surfacePressed : c.surface,
              },
              checked && { opacity: 0.5 },
            ]}>
            <ToyIcon toy={toy} size={34} />
            <Text variant="small">{toyName(toy)}</Text>
          </Pressable>
        ))}
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  shelfHead: { flexDirection: 'row', alignItems: 'center' },
  slots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
    justifyContent: 'center',
  },
  slotCol: { alignItems: 'center', gap: 2 },
  slot: {
    width: 50,
    height: 50,
    borderRadius: radius.sm,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  board: { height: 8, borderRadius: 4 },
  box: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  toy: {
    width: 72,
    alignItems: 'center',
    gap: 2,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
