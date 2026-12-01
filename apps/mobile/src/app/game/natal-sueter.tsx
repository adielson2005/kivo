import { CheckCheck, PaintBucket } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { namedColor, NatalStage, useNatal } from '@/components/natal/kit';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { decodeRow, savings, type SweaterLevel, wrongStitches, type Yarn, YARN_NAMES } from '@/domain/games/natal/sueter';
import { spoken } from '@/domain/spoken';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Suéter Pixelado: cada linha do desenho vem compactada ("3B 2V 3B"). A pessoa escolhe a lã e
 * toca nos pontos; o balde pinta a linha inteira. Conferir marca os pontos que não batem.
 */
export default function SueterGame() {
  const run = useGameRun<SweaterLevel>('natal-sueter', (l) => l.sweaters.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<SweaterLevel> }) {
  const { c } = useTheme();
  const n = useNatal();
  const { width: screen } = useWindowDimensions();
  const s = run.level.sweaters[run.index];
  const palette = s.palette as Yarn[];
  const width = decodeRow(s.rows[0])?.length ?? 0;
  const [grid, setGrid] = useState<Yarn[][]>(() => s.rows.map(() => Array<Yarn>(width).fill(palette[0])));
  const [yarn, setYarn] = useState<Yarn>(palette[1] ?? palette[0]);
  const [checked, setChecked] = useState(false);
  const [tries, setTries] = useState(0);
  const wrong = checked ? wrongStitches(s.rows, grid) : [];
  const solved = checked && wrong.length === 0;
  const t = spoken.natal.sueter;
  const save = savings(s.rows);

  const paint = (r: number, col: number) => {
    if (checked) return;
    haptic.tap();
    setGrid((g) => g.map((row, i) => (i === r ? row.map((y, j) => (j === col ? yarn : y)) : row)));
  };
  const fillRow = (r: number) => {
    if (checked) return;
    haptic.tap();
    setGrid((g) => g.map((row, i) => (i === r ? row.map(() => yarn) : row)));
  };
  const check = () => {
    const bad = wrongStitches(s.rows, grid);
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
    <SolvedPanel
      run={run}
      title={t.right}
      body={`${s.explanation} O código usou ${save.packed} letras e números para ${save.raw} pontos.`}
    />
  ) : checked ? (
    <MissPanel tries={tries} title={t.wrong} body={t.wrongBody} hint={s.hint} onRetry={() => setChecked(false)} />
  ) : (
    <Button label="Conferir o tricô" leadingIcon={CheckCheck} onPress={check} testID="sueter-check" />
  );

  const bad = new Set(wrong.map(([r, col]) => `${r},${col}`));
  // Cabe no celular: tela menos margens, o balde da linha e o código ao lado.
  const room = Math.min(screen, 640) - 40 - 24 - 30 - 96;
  const cell = Math.max(18, Math.min(36, Math.floor(room / Math.max(width, 1)) - 2));

  return (
    <GameScreen
      run={run}
      tip={t.tip}
      footer={footer}
      unit="Suéter"
      summary={{
        title: 'Tricô digital!',
        body: 'Você leu imagens compactadas. Contar repetições em vez de guardar cada ponto deixa arquivos menores, e é por isso que fotos e vídeos cabem no celular.',
      }}>
      <View style={styles.head}>
        <Text variant="subheading" style={styles.flex}>{`Tricote: ${s.name}`}</Text>
        <ListenButton text={`${s.name}. ${s.rows.map((r, i) => `Linha ${i + 1}: ${r}`).join('. ')}.`} />
      </View>

      <NatalStage label={`Suéter de ${width} por ${s.rows.length} pontos`}>
        <View style={styles.sweater}>
          {grid.map((row, r) => (
            <View key={r} style={styles.row}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Pintar a linha ${r + 1} de ${YARN_NAMES[yarn]}`}
                onPress={() => fillRow(r)}
                disabled={checked}
                hitSlop={4}
                testID={`sueter-fill-${r}`}
                style={[styles.fill, { backgroundColor: n.snow, opacity: checked ? 0.4 : 0.9 }]}>
                <PaintBucket size={14} color={n.night} />
              </Pressable>
              {row.map((y, col) => (
                <Pressable
                  key={col}
                  testID={`sueter-${r}-${col}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Linha ${r + 1}, ponto ${col + 1}: ${YARN_NAMES[y]}`}
                  disabled={checked}
                  onPress={() => paint(r, col)}
                  style={{ width: cell, height: cell }}>
                  <Svg width={cell} height={cell} viewBox="0 0 20 20">
                    <Rect width={20} height={20} fill={namedColor(n, y)} />
                    <Path d="M3 4 L10 12 L17 4" stroke="#000" strokeOpacity={0.14} strokeWidth={2} fill="none" />
                    {bad.has(`${r},${col}`) ? (
                      <Rect x={1} y={1} width={18} height={18} fill="none" stroke={n.gold} strokeWidth={2.5} />
                    ) : null}
                  </Svg>
                </Pressable>
              ))}
              <Text variant="codeSmall" color={n.onNight} style={styles.code} testID={`sueter-code-${r}`}>
                {s.rows[r]}
              </Text>
            </View>
          ))}
        </View>
      </NatalStage>

      <Text variant="small" color="textMuted">
        Lã
      </Text>
      <View style={styles.yarns}>
        {palette.map((y) => (
          <Pressable
            key={y}
            testID={`sueter-yarn-${y}`}
            accessibilityRole="radio"
            accessibilityState={{ checked: yarn === y }}
            accessibilityLabel={`${y}: ${YARN_NAMES[y]}`}
            onPress={() => setYarn(y)}
            style={[
              styles.yarn,
              {
                borderColor: yarn === y ? c.text : c.border,
                backgroundColor: c.surface,
              },
            ]}>
            <View
              style={[
                styles.swatch,
                {
                  backgroundColor: namedColor(n, y),
                  borderColor: c.borderStrong,
                },
              ]}
            />
            <Text variant="bodyStrong">{y}</Text>
            <Text variant="small" color="textMuted">
              {YARN_NAMES[y]}
            </Text>
          </Pressable>
        ))}
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  sweater: { alignSelf: 'center', gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  fill: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  code: { marginLeft: space.sm, minWidth: 90 },
  yarns: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  yarn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    borderWidth: 2,
    borderRadius: radius.full,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  swatch: { width: 18, height: 18, borderRadius: 9, borderWidth: 1 },
});
