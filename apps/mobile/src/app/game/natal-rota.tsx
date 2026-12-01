import { Undo2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { NatalStage, useNatal } from '@/components/natal/kit';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { bestTour, isClosed, nextStops, pathKm, type RouteLevel } from '@/domain/games/natal/rota';
import { spoken } from '@/domain/spoken';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const pct = (v: number) => `${((v + 10) / 120) * 100}%` as const;

/**
 * Rota da Noite de Natal: a pessoa toca nas casas na ordem da viagem. Só dá para seguir por
 * estrada que existe e passar uma vez em cada casa. Fechando a volta no Polo Norte, compara
 * com a volta mais curta possível.
 */
export default function RotaGame() {
  const run = useGameRun<RouteLevel>('natal-rota', (l) => l.maps.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<RouteLevel> }) {
  const { c } = useTheme();
  const n = useNatal();
  const map = run.level.maps[run.index];
  const home = map.nodes[0].id;
  const [path, setPath] = useState<string[]>([home]);
  const [tries, setTries] = useState(0);
  const best = bestTour(map);
  const closed = isClosed(map, path);
  const km = pathKm(map, path) ?? 0;
  const solved = closed && best !== null && km === best.km;
  const stuck = !closed && nextStops(map, path).length === 0;
  const t = spoken.natal.rota;
  const byId = (id: string) => map.nodes.find((x) => x.id === id)!;


  const go = (id: string) => {
    if (closed || stuck || !nextStops(map, path).includes(id)) return;
    const next = [...path, id];
    setPath(next);
    // A volta fechou ou travou: é a resposta deste mapa.
    const ends = isClosed(map, next) || nextStops(map, next).length === 0;
    if (!ends) return haptic.tap();
    const right = isClosed(map, next) && best !== null && pathKm(map, next) === best.km;
    if (tries === 0) run.answer(right);
    if (right) {
      haptic.success();
      run.solve();
    } else {
      haptic.error();
      setTries((x) => x + 1);
      run.miss();
    }
  };
  const undo = () => setPath((p) => (p.length > 1 ? p.slice(0, -1) : p));
  const restart = () => setPath([home]);

  const footer = solved ? (
    <SolvedPanel run={run} title={t.right} body={map.explanation} />
  ) : closed ? (
    <MissPanel tries={tries} title={t.longer} body={t.longerBody(km, best?.km ?? km)} hint={map.hint} onRetry={restart} />
  ) : stuck ? (
    <MissPanel tries={tries} title={t.stuck} body={t.stuckBody} hint={map.hint} onRetry={undo} />
  ) : (
    <Button label="Desfazer" variant="outline" leadingIcon={Undo2} onPress={undo} disabled={path.length === 1} testID="rota-undo" />
  );

  const canGo = new Set(closed || stuck ? [] : nextStops(map, path));
  const used = new Set(path.slice(1).map((id, i) => [path[i], id].sort().join('|')));

  return (
    <GameScreen
      run={run}
      tip={t.tip}
      footer={footer}
      unit="Mapa"
      summary={{
        title: 'Navegador do trenó!',
        body: 'Você resolveu o problema do caixeiro-viajante, um dos mais famosos da computação. Entregas, voos e até chips de computador usam essa ideia.',
      }}>
      <NatalStage label={`Mapa com ${map.nodes.length - 1} casas e o Polo Norte`}>
        <View style={styles.board}>
          <Svg width="100%" viewBox="-10 -10 120 120" style={{ aspectRatio: 1 }}>
            {map.edges.map((e) => {
              const a = byId(e.a);
              const b = byId(e.b);
              const on = used.has([e.a, e.b].sort().join('|'));
              return (
                <G key={`${e.a}-${e.b}`}>
                  <Line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={on ? n.gold : n.snow}
                    strokeWidth={on ? 2.4 : 1}
                    opacity={on ? 1 : 0.45}
                    strokeDasharray={on ? undefined : '3 2'}
                  />
                  <Rect x={(a.x + b.x) / 2 - 6} y={(a.y + b.y) / 2 - 5} width={12} height={9} rx={2} fill={n.night} />
                  <SvgText
                    x={(a.x + b.x) / 2}
                    y={(a.y + b.y) / 2 + 2}
                    fontSize={6}
                    fill={on ? n.gold : n.onNight}
                    textAnchor="middle"
                    fontWeight="bold">
                    {e.km}
                  </SvgText>
                </G>
              );
            })}
            {map.nodes.map((node, i) => {
              const visited = path.includes(node.id);
              return (
                <G key={node.id} transform={`translate(${node.x} ${node.y})`}>
                  {canGo.has(node.id) ? <Circle r={10} fill={n.gold} opacity={0.35} /> : null}
                  {i === 0 ? (
                    <G>
                      <Rect x={-6} y={-5} width={12} height={9} fill={n.snow} />
                      <Path d="M-8 -4 L0 -11 L8 -4 Z" fill={n.red} />
                      <Rect x={-1} y={-16} width={2} height={7} fill={n.gold} />
                    </G>
                  ) : (
                    <G>
                      <Rect x={-5} y={-3} width={10} height={8} fill={visited ? n.gold : n.redDeep} />
                      <Path d="M-7 -2 L0 -9 L7 -2 Z" fill={visited ? n.goldDeep : n.red} />
                    </G>
                  )}
                  <SvgText y={14} fontSize={6} fill={n.onNight} textAnchor="middle">
                    {node.label}
                  </SvgText>
                </G>
              );
            })}
          </Svg>
          <View style={StyleSheet.absoluteFill}>
            {map.nodes.map((node) => (
              <Pressable
                key={node.id}
                testID={`rota-node-${node.id}`}
                accessibilityRole="button"
                accessibilityLabel={`${node.label}${canGo.has(node.id) ? ', pode ir' : ''}`}
                disabled={!canGo.has(node.id)}
                onPress={() => go(node.id)}
                style={[styles.spot, { left: pct(node.x), top: pct(node.y) }]}
              />
            ))}
          </View>
        </View>
        <Text variant="caption" color={n.onNight} testID="rota-km">
          {path.map((id) => byId(id).label).join(' → ')} · {km} km
        </Text>
      </NatalStage>

      <View style={[styles.stops, { borderColor: c.border }]}>
        <Text variant="small" color="textMuted">
          Próxima parada
        </Text>
        <View style={styles.stopRow}>
          {map.nodes
            .filter((node) => canGo.has(node.id))
            .map((node) => (
              <Pressable
                key={node.id}
                accessibilityRole="button"
                onPress={() => go(node.id)}
                testID={`rota-go-${node.id}`}
                style={[styles.stop, { backgroundColor: c.surfaceMuted }]}>
                <Text variant="callout">{`${node.label} (+${pathKm(map, [path[path.length - 1], node.id])} km)`}</Text>
              </Pressable>
            ))}
        </View>
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  board: { width: '100%', maxWidth: 420, alignSelf: 'center' },
  spot: {
    position: 'absolute',
    width: 44,
    height: 44,
    marginLeft: -22,
    marginTop: -22,
    borderRadius: 22,
  },
  stops: {
    gap: space.xs,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.md,
  },
  stopRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  stop: {
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.full,
  },
});
