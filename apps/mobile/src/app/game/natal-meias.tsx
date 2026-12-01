import { CheckCheck } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { CodeBlock, type LineState } from '@/components/learning/CodeBlock';
import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { NatalStage, Stepper, useNatal } from '@/components/natal/kit';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { execute, MAX_CANDIES, type StockingLevel, wrongStockings } from '@/domain/games/natal/meias';
import { spoken } from '@/domain/spoken';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** Posições dos doces dentro da meia (até 20). */
const CANDY = Array.from({ length: MAX_CANDIES }, (_, i) => [10 + (i % 4) * 7, 14 + Math.floor(i / 4) * 7] as const);

/**
 * Meias na Lareira: o programa muda as meias-variáveis linha a linha. A pessoa põe em cada
 * meia os doces que ela tem no fim e confere.
 */
export default function MeiasGame() {
  const run = useGameRun<StockingLevel>('natal-meias', (l) => l.programs.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<StockingLevel> }) {
  const { c } = useTheme();
  const n = useNatal();
  const p = run.level.programs[run.index];
  const names = execute(p.lines).names;
  const [guess, setGuess] = useState<Record<string, number>>(() => Object.fromEntries(names.map((x) => [x, 0])));
  const [checked, setChecked] = useState(false);
  const [tries, setTries] = useState(0);
  const wrong = checked ? wrongStockings(p.lines, guess) : [];
  const solved = checked && wrong.length === 0;
  const t = spoken.natal.meias;
  const tones = [n.red, n.green, n.gold, n.blue];

  const check = () => {
    const bad = wrongStockings(p.lines, guess);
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
    <Button label="Conferir as meias" leadingIcon={CheckCheck} onPress={check} testID="meias-check" />
  );

  const lineStates: Record<number, LineState> = solved ? Object.fromEntries(p.lines.map((_, i) => [i, 'ok'])) : {};

  return (
    <GameScreen
      run={run}
      tip={t.tip}
      footer={footer}
      unit="Programa"
      summary={{
        title: 'Guardião das meias!',
        body: 'Acompanhar o valor de cada variável linha a linha é a habilidade mais usada para entender e consertar programas.',
      }}>
      <View style={styles.codeHead}>
        <Text variant="bodyStrong" style={styles.flex}>
          O programa
        </Text>
        <ListenButton text={p.lines.join('. ')} />
      </View>
      <CodeBlock lines={p.lines} lang="python" lineStates={lineStates} testID="meias-code" />

      <NatalStage label="Lareira com as meias penduradas">
        <View style={[styles.mantel, { backgroundColor: n.wood }]} />
        <View style={styles.socks}>
          {names.map((name, i) => {
            const count = guess[name] ?? 0;
            const bad = wrong.includes(name);
            const tone = tones[i % tones.length];
            return (
              <View key={name} style={styles.sock} testID={`meia-${name}`}>
                <Svg width={56} height={74} viewBox="0 0 44 58">
                  <Rect x={8} y={0} width={24} height={9} rx={3} fill={n.snow} />
                  <Path
                    d="M10 9 H30 V36 Q30 46 22 50 L10 56 Q2 58 2 50 Q2 44 10 41 Z"
                    fill={tone}
                    stroke={bad ? n.gold : 'none'}
                    strokeWidth={2.5}
                  />
                  {CANDY.slice(0, count).map(([x, y], k) => (
                    <Circle key={k} cx={x + 2} cy={y} r={2.6} fill={k % 2 ? n.snow : n.gold} />
                  ))}
                </Svg>
                <Text variant="bodyStrong" color={n.onNight}>
                  {name}
                </Text>
              </View>
            );
          })}
        </View>
      </NatalStage>

      <View style={styles.controls}>
        {names.map((name) => (
          <View key={name} style={[styles.control, { borderColor: wrong.includes(name) ? c.danger : c.border }]}>
            <Text variant="code" style={styles.flex}>
              {name}
            </Text>
            <Stepper
              value={guess[name] ?? 0}
              min={0}
              max={MAX_CANDIES}
              onChange={(v) => setGuess((g) => ({ ...g, [name]: v }))}
              label={`Doces na meia ${name}`}
              testID={`meias-${name}`}
              disabled={checked}
            />
          </View>
        ))}
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  codeHead: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  mantel: { height: 10, borderRadius: 4 },
  socks: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  sock: { alignItems: 'center', gap: 2 },
  controls: { gap: space.xs },
  control: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
});
