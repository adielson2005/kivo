import { Lightbulb } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { Bulb, namedColor, NatalStage, useNatal } from '@/components/natal/kit';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Choice';
import { Text } from '@/components/ui/Text';
import { type BlinkLevel, type BlinkRule, lit, pattern, ruleText, wrongBulbs } from '@/domain/games/natal/pisca';
import { spoken } from '@/domain/spoken';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const TICK_MS = 700;
const ruleKey = (r: BlinkRule) => `${r.every}-${r.offset}`;

/**
 * Pisca-pisca: a árvore pisca no ritmo do desenho pedido. Embaixo, a linha do tempo de cada
 * lâmpada; a pessoa escolhe a regra e, ao ligar, vê como a escolha piscaria ao lado do desenho.
 */
export default function PiscaGame() {
  const run = useGameRun<BlinkLevel>('natal-pisca', (l) => l.puzzles.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<BlinkLevel> }) {
  const { c } = useTheme();
  const n = useNatal();
  const p = run.level.puzzles[run.index];
  const [chosen, setChosen] = useState<Record<string, BlinkRule | null>>({});
  const [checked, setChecked] = useState(false);
  const [tries, setTries] = useState(0);
  const [tick, setTick] = useState(0);
  const wrong = checked ? wrongBulbs(p, chosen) : [];
  const solved = checked && wrong.length === 0;
  const complete = p.bulbs.every((b) => chosen[b.id]);
  const t = spoken.natal.pisca;

  // A árvore pisca o desenho pedido, em volta, para dar para observar.
  useEffect(() => {
    const id = setInterval(() => setTick((x) => (x + 1) % p.steps), TICK_MS);
    return () => clearInterval(id);
  }, [p.steps]);

  const pick = (bulb: string, rule: BlinkRule) => {
    if (checked) return;
    setChosen((s) => ({ ...s, [bulb]: rule }));
  };
  const check = () => {
    const bad = wrongBulbs(p, chosen);
    if (tries === 0) run.answer(bad.length === 0);
    setChecked(true);
    if (bad.length === 0) {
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
    <Button label="Ligar o pisca-pisca" leadingIcon={Lightbulb} onPress={check} disabled={!complete} testID="pisca-check" />
  );

  const spots = [
    [50, 22],
    [38, 42],
    [62, 50],
    [32, 66],
    [68, 72],
  ];

  return (
    <GameScreen
      run={run}
      tip={t.tip}
      footer={footer}
      unit="Pisca-pisca"
      summary={{
        title: 'Mestre das luzes!',
        body: 'Com o resto da divisão, um programa repete padrões sem fim: semáforos, animações, turnos de jogo e o seu pisca-pisca.',
      }}>
      <NatalStage label="Árvore de Natal piscando o desenho pedido">
        <View style={styles.treeRow}>
          <Svg width={150} height={150} viewBox="0 0 100 100">
            <Path d="M50 6 L80 40 H66 L88 70 H70 L92 92 H8 L30 70 H12 L34 40 H20 Z" fill={n.green} />
            <Rect x={45} y={92} width={10} height={8} fill={n.wood} />
            <Circle cx={50} cy={6} r={5} fill={n.gold} />
            {p.bulbs.map((b, i) => {
              const [x, y] = spots[i] ?? [50, 50];
              const on = lit(b.rule, tick);
              return <Circle key={b.id} cx={x} cy={y} r={on ? 6 : 4} fill={namedColor(n, b.color)} opacity={on ? 1 : 0.3} />;
            })}
          </Svg>
          <View style={styles.clock}>
            <Text variant="eyebrow" color={n.onNight}>
              Passo
            </Text>
            <Text variant="stat" color={n.gold}>
              {tick}
            </Text>
          </View>
        </View>
      </NatalStage>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.timeline}>
          <View style={styles.tlRow}>
            <View style={styles.tlLabel} />
            {Array.from({ length: p.steps }, (_, s) => (
              <Text key={s} variant="small" color="textMuted" style={styles.tlCell} align="center">
                {s}
              </Text>
            ))}
          </View>
          {p.bulbs.map((b, i) => {
            const target = pattern(b.rule, p.steps);
            const mine = pattern(chosen[b.id] ?? null, p.steps);
            const bad = wrong.includes(b.id);
            return (
              <View key={b.id} style={[styles.tlBlock, { borderColor: bad ? c.danger : 'transparent' }]} testID={`pisca-row-${b.id}`}>
                <View style={styles.tlRow}>
                  <Text variant="small" style={styles.tlLabel}>
                    {`Lâmpada ${i + 1}`}
                  </Text>
                  {target.map((on, s) => (
                    <View key={s} style={styles.tlCell}>
                      <Bulb color={namedColor(n, b.color)} on={on} size={18} />
                    </View>
                  ))}
                </View>
                {checked ? (
                  <View style={styles.tlRow}>
                    <Text variant="small" color="textMuted" style={styles.tlLabel}>
                      sua regra
                    </Text>
                    {mine.map((on, s) => (
                      <View key={s} style={styles.tlCell}>
                        <View
                          style={[
                            styles.dot,
                            {
                              backgroundColor: on ? namedColor(n, b.color) : c.track,
                            },
                          ]}
                        />
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </ScrollView>

      {p.bulbs.map((b, i) => (
        <View key={b.id} style={styles.pickRow}>
          <View style={styles.pickHead}>
            <Bulb color={namedColor(n, b.color)} on size={18} />
            <Text variant="bodyStrong">{`Lâmpada ${i + 1} (${b.color})`}</Text>
          </View>
          <View style={styles.chips}>
            {p.choices.map((r) => (
              <Chip
                key={ruleKey(r)}
                label={ruleText(r)}
                selected={chosen[b.id] ? ruleKey(chosen[b.id]!) === ruleKey(r) : false}
                role="radio"
                onPress={() => pick(b.id, r)}
                testID={`pisca-${b.id}-${ruleKey(r)}`}
              />
            ))}
          </View>
        </View>
      ))}
    </GameScreen>
  );
}

const CELL = 26;
const styles = StyleSheet.create({
  treeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xl,
  },
  clock: { alignItems: 'center', minWidth: 56 },
  timeline: { gap: space.xs },
  tlBlock: { borderWidth: 1.5, borderRadius: radius.sm, paddingVertical: 2 },
  tlRow: { flexDirection: 'row', alignItems: 'center' },
  tlLabel: { width: 84 },
  tlCell: { width: CELL, alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  pickRow: { gap: space.xs },
  pickHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
});
