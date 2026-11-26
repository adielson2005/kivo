import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { type PixelLevel, wrongCells } from '@/domain/games/pixels';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, typography } from '@/theme/tokens';

/** Quadradinho menor em desenhos largos: cabe numa tela de celular. */
const cellFor = (width: number) => (width > 6 ? 28 : 36);

/**
 * Pixel a Pixel: o desenho vem em código, uma linha de zeros e uns por linha da grade. A pessoa
 * pinta os quadradinhos (1) e confere. Errou: os quadradinhos diferentes ficam marcados.
 */
export default function PixelsGame() {
  const run = useGameRun<PixelLevel>('pixels', (l) => l.arts.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<PixelLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const art = run.level.arts[run.index];
  const [painted, setPainted] = useState<boolean[][]>(() => art.rows.map((r) => Array.from(r, () => false)));
  const [result, setResult] = useState<'ok' | 'miss' | null>(null);
  const [marked, setMarked] = useState<string[]>([]);
  const [tries, setTries] = useState(0);
  const solved = result === 'ok';

  const toggle = (r: number, col: number) => {
    if (solved || result === 'miss') return;
    haptic.tap();
    setMarked([]);
    setPainted((p) => p.map((row, i) => (i === r ? row.map((v, j) => (j === col ? !v : v)) : row)));
  };

  const check = () => {
    const wrong = wrongCells(art.rows, painted);
    if (tries === 0) run.answer(wrong.length === 0);
    if (!wrong.length) {
      haptic.success();
      setResult('ok');
      run.solve();
      return;
    }
    haptic.error();
    setMarked(wrong.map(([r, col]) => `${r}-${col}`));
    setTries((t) => t + 1);
    setResult('miss');
    run.miss();
  };

  const footer = solved ? (
    <SolvedPanel run={run} title={spoken.pixels.right} body={art.explanation} />
  ) : result === 'miss' ? (
    <MissPanel tries={tries} title={spoken.pixels.wrong} body={spoken.pixels.wrongBody} hint={art.hint} onRetry={() => setResult(null)} />
  ) : (
    <Button label="Conferir desenho" icon={Check} onPress={check} testID="pixels-check" />
  );

  return (
    <GameScreen
      run={run}
      tip={spoken.pixels.tip}
      footer={footer}
      unit="Desenho"
      summary={{
        title: 'Artista de pixels!',
        body: 'Toda imagem digital é uma grade de pixels guardada como números. Você acabou de fazer o que a placa de vídeo faz milhões de vezes por segundo.',
      }}>
      <View style={styles.ask}>
        <Text variant="subheading" style={[styles.flex, read('subheading')]} accessibilityRole="header" testID="pixels-name">
          {art.name}
        </Text>
        <ListenButton text={spoken.pixels.question(art.name, art.rows)} />
      </View>
      <View style={styles.board} testID="pixels-grid">
        {art.rows.map((row, r) => (
          <View key={r} style={styles.row}>
            <Text style={[typography.code, styles.bits, { color: c.textMuted }]}>{row}</Text>
            {Array.from(row).map((_, col) => {
              const on = painted[r][col];
              const bad = marked.includes(`${r}-${col}`);
              return (
                <Pressable
                  key={col}
                  testID={`pixel-${r}-${col}`}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`Linha ${r + 1}, coluna ${col + 1}${bad ? ', diferente do código' : ''}`}
                  onPress={() => toggle(r, col)}
                  style={[
                    styles.cell,
                    { width: cellFor(row.length), height: cellFor(row.length) },
                    { backgroundColor: on ? c.text : c.surface, borderColor: bad ? c.danger : c.border },
                    bad && styles.bad,
                  ]}
                />
              );
            })}
          </View>
        ))}
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  board: { gap: 4, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bits: { width: 88, textAlign: 'right', marginRight: space.sm },
  cell: { borderWidth: 1, borderRadius: radius.sm },
  bad: { borderWidth: 3 },
});
