import { Check, ImageIcon, Plus, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { blockInfo, firstDiff, pieces, sameLayout, type UiBlock, type UiLevel } from '@/domain/games/uiBuilder';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, typography } from '@/theme/tokens';

/**
 * Construtor de Interfaces: um pedido (e, nas primeiras fases, o rascunho da tela) e uma caixa
 * de peças. Quem joga empilha as peças de cima para baixo; cada uma mostra a etiqueta HTML que
 * a cria. Ensina componentes, a estrutura de uma página e a ler um pedido de tela.
 */
export default function UiBuilderGame() {
  const run = useGameRun<UiLevel>('ui-builder', (l) => l.screens.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<UiLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const screen = run.level.screens[run.index];
  const [box] = useState(() => pieces(screen));
  const [placed, setPlaced] = useState<number[]>([]);
  const [result, setResult] = useState<'right' | 'wrong' | null>(null);
  const [tries, setTries] = useState(0);
  const solved = result === 'right';
  const built = placed.map((i) => box[i]);
  const sketch = screen.sketch !== false;

  const add = (i: number) => {
    if (solved) return;
    haptic.tap();
    setResult(null);
    setPlaced((p) => [...p, i]);
  };
  const remove = (i: number) => {
    if (solved) return;
    haptic.tap();
    setResult(null);
    setPlaced((p) => p.filter((x) => x !== i));
  };

  const confirm = () => {
    const right = sameLayout(built, screen.target);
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

  const diff = firstDiff(built, screen.target);
  const footer = solved ? (
    <SolvedPanel run={run} title={spoken.uiBuilder.right} body={screen.explanation} />
  ) : result === 'wrong' ? (
    <MissPanel
      tries={tries}
      title={spoken.uiBuilder.wrong}
      body={diff <= 0 ? spoken.uiBuilder.wrongStart : spoken.uiBuilder.wrongBody(diff)}
      hint={screen.hint}
      onRetry={() => setResult(null)}
    />
  ) : (
    <Button label="Conferir" icon={Check} onPress={confirm} disabled={placed.length === 0} testID="ui-check" />
  );

  return (
    <GameScreen
      run={run}
      tip={spoken.uiBuilder.tip}
      footer={footer}
      unit="Tela"
      summary={{
        title: 'Você monta telas!',
        body: 'Toda tela é uma pilha de peças, e cada peça é uma etiqueta HTML. Com o CSS, depois, vêm as cores, os espaços e as fontes.',
      }}>
      <View style={[styles.brief, { backgroundColor: c.surfaceMuted }]}>
        <Text variant="body" style={[styles.flex, read('body')]} testID="ui-brief">
          {screen.brief}
        </Text>
        <ListenButton text={screen.brief} />
      </View>

      <View style={styles.frames}>
        {sketch ? (
          <View style={styles.frameCol}>
            <Text variant="small" color="textMuted">
              Rascunho
            </Text>
            <View style={[styles.phone, { borderColor: c.borderStrong, backgroundColor: c.surface }]} accessible accessibilityLabel="Rascunho da tela pronta" testID="ui-sketch">
              {screen.target.map((b, i) => (
                <Wire key={i} block={b} />
              ))}
            </View>
          </View>
        ) : null}
        <View style={styles.frameCol}>
          <Text variant="small" color="textMuted">
            Sua tela
          </Text>
          <View style={[styles.phone, { borderColor: solved ? c.success : c.accent, backgroundColor: c.surface }]} testID="ui-built">
            {placed.length === 0 ? (
              <View style={styles.empty}>
                <Plus size={20} color={c.textSubtle} />
                <Text variant="small" color="textSubtle" align="center">
                  Toque nas peças abaixo
                </Text>
              </View>
            ) : (
              placed.map((pi, i) => (
                <Pressable
                  key={pi}
                  testID={`ui-placed-${i}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${i + 1}: ${blockInfo[box[pi]].name}. Toque para tirar`}
                  disabled={solved}
                  onPress={() => remove(pi)}
                  style={(s) => [styles.placed, (s.pressed || isHovered(s)) && { backgroundColor: c.dangerSoft }]}>
                  <RNText style={[typography.codeSmall, styles.tag, { color: c.textMuted }]}>{blockInfo[box[pi]].tag}</RNText>
                  <Wire block={box[pi]} />
                </Pressable>
              ))
            )}
          </View>
        </View>
      </View>

      <Text variant="subheading" accessibilityRole="header">
        Caixa de peças
      </Text>
      <View style={styles.box}>
        {box.map((b, i) =>
          placed.includes(i) ? null : (
            <Pressable
              key={i}
              testID={`ui-piece-${i}`}
              accessibilityRole="button"
              accessibilityLabel={`Pôr ${blockInfo[b].name}, ${blockInfo[b].tag}`}
              disabled={solved}
              onPress={() => add(i)}
              style={(s) => [
                styles.piece,
                { borderColor: c.border, backgroundColor: s.pressed || isHovered(s) ? c.surfaceMuted : c.surface },
              ]}>
              <Text variant="bodyStrong">{blockInfo[b].name}</Text>
              <RNText style={[typography.codeSmall, { color: c.codeFn }]}>{blockInfo[b].tag}</RNText>
            </Pressable>
          ),
        )}
        {placed.length === box.length ? (
          <View style={styles.boxEmpty}>
            <X size={16} color={c.textSubtle} />
            <Text variant="small" color="textSubtle">
              Caixa vazia
            </Text>
          </View>
        ) : null}
      </View>
    </GameScreen>
  );
}

/** O desenho simplificado de cada peça, como num rascunho de papel. */
function Wire({ block }: { block: UiBlock }) {
  const { c } = useTheme();
  const ink = c.textSubtle;
  const soft = c.surfaceMuted;
  switch (block) {
    case 'header':
      return (
        <View style={[styles.wHeader, { backgroundColor: soft }]}>
          <View style={[styles.dot, { backgroundColor: ink }]} />
          <View style={[styles.bar, { width: '40%', backgroundColor: ink }]} />
        </View>
      );
    case 'nav':
      return (
        <View style={styles.wNav}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.pill, { borderColor: ink }]} />
          ))}
        </View>
      );
    case 'title':
      return <View style={[styles.wTitle, { backgroundColor: c.text }]} />;
    case 'text':
      return (
        <View style={styles.wText}>
          <View style={[styles.bar, { width: '100%', backgroundColor: ink }]} />
          <View style={[styles.bar, { width: '75%', backgroundColor: ink }]} />
        </View>
      );
    case 'image':
      return (
        <View style={[styles.wImage, { backgroundColor: soft }]}>
          <ImageIcon size={18} color={ink} />
        </View>
      );
    case 'list':
      return (
        <View style={styles.wText}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={styles.wListRow}>
              <View style={[styles.dot, { backgroundColor: ink }]} />
              <View style={[styles.bar, { width: '60%', backgroundColor: ink }]} />
            </View>
          ))}
        </View>
      );
    case 'input':
      return <View style={[styles.wInput, { borderColor: ink }]} />;
    case 'button':
      return <View style={[styles.wButton, { backgroundColor: c.accent }]} />;
    case 'link':
      return <View style={[styles.wLink, { backgroundColor: c.primary }]} />;
    case 'footer':
      return <View style={[styles.wFooter, { backgroundColor: soft }]} />;
  }
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  brief: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg },
  frames: { flexDirection: 'row', gap: space.md },
  frameCol: { flex: 1, gap: space.xs },
  phone: { borderWidth: 2, borderRadius: radius.lg, padding: space.sm, gap: 6, minHeight: 200 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xs, paddingVertical: space.xl },
  placed: { borderRadius: radius.sm, paddingHorizontal: 2, paddingVertical: 2, gap: 2 },
  tag: { fontSize: 10, lineHeight: 12 },
  box: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  piece: { paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.md, borderWidth: 1.5, gap: 2, minWidth: 96 },
  boxEmpty: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  bar: { height: 4, borderRadius: 2 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  pill: { flex: 1, height: 8, borderRadius: 4, borderWidth: 1.5 },
  wHeader: { height: 18, borderRadius: 4, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 6 },
  wNav: { flexDirection: 'row', gap: 4 },
  wTitle: { height: 9, width: '70%', borderRadius: 3 },
  wText: { gap: 4 },
  wImage: { height: 44, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  wListRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  wInput: { height: 16, borderRadius: 4, borderWidth: 1.5 },
  wButton: { height: 16, borderRadius: 8 },
  wLink: { height: 3, width: '35%', borderRadius: 2 },
  wFooter: { height: 12, borderRadius: 4 },
});
