import { ArrowLeft, ArrowRight } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { build, type BstLevel, insertValue, layout, route } from '@/domain/games/bst';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const W = 320;
const ROW = 56;

/**
 * Árvore de Busca: cada número novo começa na raiz. Em cada nó, a pessoa decide: menor vai
 * para a esquerda, maior para a direita. Chegou numa vaga vazia, o número entra ali.
 */
export default function BstGame() {
  const run = useGameRun<BstLevel>('bst', (l) => l.rounds.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<BstLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const round = run.level.rounds[run.index];
  const [tree, setTree] = useState(() => build(round.tree));
  const [k, setK] = useState(0);
  const [stepAt, setStepAt] = useState(0);
  const [missed, setMissed] = useState(false);
  const [tries, setTries] = useState(0);
  const solved = k >= round.insert.length;
  const value = round.insert[Math.min(k, round.insert.length - 1)];
  const path = route(tree, value);
  const node = path[stepAt]?.node;

  const go = (left: boolean) => {
    if (solved || missed || !path[stepAt]) return;
    if (left !== path[stepAt].left) {
      if (tries === 0) run.answer(false);
      haptic.error();
      setMissed(true);
      setTries((t) => t + 1);
      run.miss();
      return;
    }
    haptic.tap();
    if (stepAt + 1 < path.length) return setStepAt(stepAt + 1);
    // Chegou na vaga: o número entra na árvore.
    setTree((t) => insertValue(t, value));
    setStepAt(0);
    const next = k + 1;
    setK(next);
    if (next >= round.insert.length) {
      if (tries === 0) run.answer(true);
      haptic.success();
      run.solve();
    }
  };

  const nodes = layout(tree);
  const cols = Math.max(1, nodes.length);
  const rows = Math.max(...nodes.map((n) => n.row), 0) + 1;
  const pos = (value: number) => {
    const n = nodes.find((x) => x.value === value);
    return n ? { x: ((n.col + 0.5) / cols) * W, y: n.row * ROW + 24 } : { x: 0, y: 0 };
  };
  const placed = round.insert.slice(0, k);

  const footer = solved ? (
    <SolvedPanel run={run} title={spoken.bst.right} body={round.explanation} />
  ) : missed ? (
    <MissPanel tries={tries} title={spoken.bst.wrong} body={spoken.bst.wrongBody} hint={round.hint} onRetry={() => setMissed(false)} />
  ) : (
    <View style={styles.choices}>
      <Button label="Menor: esquerda" leadingIcon={ArrowLeft} variant="outline" onPress={() => go(true)} testID="bst-left" style={styles.flex} />
      <Button label="Maior: direita" icon={ArrowRight} onPress={() => go(false)} testID="bst-right" style={styles.flex} />
    </View>
  );

  return (
    <GameScreen
      run={run}
      tip={spoken.bst.tip}
      footer={footer}
      unit="Árvore"
      summary={{
        title: 'Árvore em ordem!',
        body: 'Árvores de busca deixam achar, pôr e tirar dados muito rápido. Bancos de dados e sistemas de arquivos usam essa ideia o tempo todo.',
      }}>
      {solved ? null : (
        <View style={styles.ask}>
          <Text variant="subheading" style={[styles.flex, read('subheading')]} accessibilityRole="header" testID="bst-ask">
            Inserir {value}: compare com {node?.value}
          </Text>
          {node ? <ListenButton text={spoken.bst.ask(value, node.value)} /> : null}
        </View>
      )}
      <View style={styles.tree} accessibilityLabel={`Árvore com ${nodes.length} números`}>
        <Svg width="100%" height={rows * ROW + 8} viewBox={`0 0 ${W} ${rows * ROW + 8}`}>
          {nodes
            .filter((n) => n.parent !== null)
            .map((n) => {
              const a = pos(n.parent as number);
              const b = pos(n.value);
              return <Line key={`l-${n.value}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={c.border} strokeWidth={2} />;
            })}
          {nodes.map((n) => {
            const p = pos(n.value);
            const current = !solved && !missed && n.value === node?.value;
            const fresh = placed.includes(n.value);
            return (
              <Circle
                key={`c-${n.value}`}
                cx={p.x}
                cy={p.y}
                r={18}
                fill={current ? c.accent : fresh ? c.successSoft : c.surface}
                stroke={current ? c.accent : fresh ? c.success : c.text}
                strokeWidth={2}
              />
            );
          })}
          {nodes.map((n) => {
            const p = pos(n.value);
            const current = !solved && !missed && n.value === node?.value;
            return (
              <SvgText key={`t-${n.value}`} x={p.x} y={p.y + 5} fontSize={14} fontWeight="700" textAnchor="middle" fill={current ? c.onAccent : c.text}>
                {n.value}
              </SvgText>
            );
          })}
        </Svg>
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  tree: { alignSelf: 'stretch' },
  choices: { flexDirection: 'row', gap: space.md },
});
