import { Undo2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { cheapest, edgeCost, type GraphLevel, pathCost } from '@/domain/games/graph';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const NODE = 44;
const PAD = NODE / 2 + 4;

/**
 * Caminho Mais Curto: pontos ligados, cada ligação com um custo. A pessoa monta a rota tocando
 * vizinhos, da largada à chegada. Chegou, confere: se havia rota mais barata, tenta de novo.
 * É o problema que GPS e roteadores de internet resolvem o tempo todo.
 */
export default function GraphGame() {
  const run = useGameRun<GraphLevel>('graph', (l) => l.maps.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<GraphLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const map = run.level.maps[run.item];
  const best = cheapest(map) ?? 0;
  const [path, setPath] = useState<string[]>([map.start]);
  const [result, setResult] = useState<'right' | 'wrong' | null>(null);
  const [tries, setTries] = useState(0);
  const [w, setW] = useState(0);
  const h = w * 0.72;
  const last = path[path.length - 1];
  const cost = pathCost(map, path);
  const solved = result === 'right';

  const pos = (id: string) => {
    const n = map.nodes.find((x) => x.id === id)!;
    return { x: PAD + ((w - 2 * PAD) * n.x) / 100, y: PAD + ((h - 2 * PAD) * n.y) / 100 };
  };
  const inPath = (a: string, b: string) => path.some((id, i) => i > 0 && ((path[i - 1] === a && id === b) || (path[i - 1] === b && id === a)));

  const tap = (id: string) => {
    if (result) return;
    if (id === last && path.length > 1) return undo();
    if (path.includes(id) || edgeCost(map, last, id) === null) return haptic.error();
    haptic.tap();
    const next = [...path, id];
    setPath(next);
    if (id !== map.end) return;
    const total = pathCost(map, next);
    const right = total === best;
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

  const undo = () => {
    haptic.tap();
    setPath((p) => (p.length > 1 ? p.slice(0, -1) : p));
  };

  const label = (id: string) => map.nodes.find((n) => n.id === id)?.label ?? id;
  const footer = solved ? (
    <SolvedPanel run={run} title={spoken.graph.right} body={`${path.map(label).join(' → ')}: custo ${cost}. ${map.explanation}`} />
  ) : result === 'wrong' ? (
    <MissPanel
      tries={tries}
      title={spoken.graph.wrong}
      body={spoken.graph.wrongBody(cost)}
      hint={map.hint}
      onRetry={() => {
        setPath([map.start]);
        setResult(null);
      }}
    />
  ) : (
    <Button label="Desfazer o último passo" variant="outline" leadingIcon={Undo2} onPress={undo} disabled={path.length < 2} testID="graph-undo" />
  );

  return (
    <GameScreen
      run={run}
      tip={spoken.graph.tip}
      footer={footer}
      unit="Mapa"
      summary={{
        title: 'Rotas otimizadas!',
        body: 'Pontos ligados com custos formam um grafo. Achar o caminho mais barato nele é o que fazem o GPS, os jogos e os roteadores da internet.',
      }}>
      <View style={styles.head}>
        <Text variant="callout" style={[styles.flex, read('callout')]}>
          De {label(map.start)} até {label(map.end)}, gastando o mínimo.
        </Text>
        <Text variant="bodyStrong" testID="graph-cost">
          Custo: {cost}
        </Text>
      </View>

      <View
        style={[styles.board, { borderColor: c.border, backgroundColor: c.surface }]}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        accessibilityLabel={`Mapa com ${map.nodes.length} pontos. Caminho até agora: ${path.map(label).join(', ')}`}>
        {w > 0 ? (
          <>
            <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
              {map.edges.map((e) => {
                const a = pos(e.from);
                const b = pos(e.to);
                const on = inPath(e.from, e.to);
                return (
                  <Line
                    key={`${e.from}-${e.to}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={on ? (solved ? c.success : c.accent) : c.borderStrong}
                    strokeWidth={on ? 5 : 2}
                    strokeLinecap="round"
                  />
                );
              })}
              {map.edges.map((e) => {
                const a = pos(e.from);
                const b = pos(e.to);
                const mx = (a.x + b.x) / 2;
                const my = (a.y + b.y) / 2;
                return (
                  <Rect key={`r-${e.from}-${e.to}`} x={mx - 13} y={my - 11} width={26} height={22} rx={6} fill={c.surface} stroke={c.border} />
                );
              })}
              {map.edges.map((e) => {
                const a = pos(e.from);
                const b = pos(e.to);
                return (
                  <SvgText
                    key={`t-${e.from}-${e.to}`}
                    x={(a.x + b.x) / 2}
                    y={(a.y + b.y) / 2 + 5}
                    fontSize={14}
                    fontWeight="bold"
                    fill={c.text}
                    textAnchor="middle">
                    {e.cost}
                  </SvgText>
                );
              })}
            </Svg>
            {map.nodes.map((n) => {
              const p = pos(n.id);
              const visited = path.includes(n.id);
              const isEnd = n.id === map.end;
              const reachable = !result && !visited && edgeCost(map, last, n.id) !== null;
              return (
                <Pressable
                  key={n.id}
                  testID={`graph-node-${n.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${n.label}${n.id === map.start ? ', largada' : ''}${isEnd ? ', chegada' : ''}${visited ? ', no caminho' : ''}${reachable ? `, custo ${edgeCost(map, last, n.id)} daqui` : ''}`}
                  onPress={() => tap(n.id)}
                  hitSlop={6}
                  style={[
                    styles.node,
                    {
                      left: p.x - NODE / 2,
                      top: p.y - NODE / 2,
                      backgroundColor: visited ? (solved ? c.successFill : c.accent) : isEnd ? c.successSoft : c.surface,
                      borderColor: reachable ? c.accent : isEnd ? c.success : c.borderStrong,
                      borderWidth: reachable ? 3 : 2,
                    },
                  ]}>
                  <Text variant="bodyStrong" style={visited ? { color: c.onAccent } : null}>
                    {n.label}
                  </Text>
                </Pressable>
              );
            })}
          </>
        ) : null}
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  board: { width: '100%', aspectRatio: 1 / 0.72, borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  node: { position: 'absolute', width: NODE, height: NODE, borderRadius: NODE / 2, alignItems: 'center', justifyContent: 'center' },
});
