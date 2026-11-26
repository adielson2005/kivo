import { Check, Minus, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { CHANNELS, hex, inkOn, offChannels, type Rgb, type RgbLevel, rgbText, sameColor } from '@/domain/games/rgb';
import { spoken } from '@/domain/spoken';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const CHANNEL_COLOR = ['#E5484D', '#30A46C', '#3E63DD'];

/**
 * Mistura de Cores: vermelho, verde e azul, cada um com algumas intensidades. A pessoa ajusta
 * os três canais e vê a mistura ao lado da cor pedida. Na última fase só aparece o código
 * hexadecimal: é ler #FF8000 como "muito vermelho, meio verde, nada de azul".
 */
export default function RgbGame() {
  const run = useGameRun<RgbLevel>('rgb', (l) => l.targets.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<RgbLevel> }) {
  const { c } = useTheme();
  const { values } = run.level;
  const target = run.level.targets[run.index];
  const [steps, setSteps] = useState([0, 0, 0]);
  const [result, setResult] = useState<'right' | 'wrong' | null>(null);
  const [tries, setTries] = useState(0);
  const solved = result === 'right';
  const mine = steps.map((s) => values[s]) as Rgb;
  const code = hex(target.rgb);

  const bump = (channel: number, by: number) => {
    if (solved) return;
    haptic.tap();
    setResult(null);
    setSteps((s) => s.map((v, i) => (i === channel ? Math.min(values.length - 1, Math.max(0, v + by)) : v)));
  };

  const confirm = () => {
    const right = sameColor(mine, target.rgb);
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

  const footer = solved ? (
    <SolvedPanel run={run} title={spoken.rgb.right} body={spoken.rgb.solved(target.name, code, target.explanation)} />
  ) : result === 'wrong' ? (
    <MissPanel
      tries={tries}
      title={spoken.rgb.wrong}
      body={spoken.rgb.wrongBody(offChannels(mine, target.rgb))}
      hint={`Pedido: ${rgbText(target.rgb)}.`}
      onRetry={() => setResult(null)}
    />
  ) : (
    <Button label="Conferir" icon={Check} onPress={confirm} testID="rgb-check" />
  );

  return (
    <GameScreen
      run={run}
      tip={spoken.rgb.tip}
      footer={footer}
      unit="Cor"
      summary={{
        title: 'Você mistura luz!',
        body: 'Cada ponto da tela é um trio de luzes vermelha, verde e azul. O código #RRGGBB diz quanto de cada, de 00 a FF.',
      }}>
      <View style={styles.swatches}>
        <View style={styles.swatchBox}>
          <View
            style={[styles.swatch, { borderColor: c.border, backgroundColor: target.hexOnly && !solved ? c.surfaceMuted : code }]}
            accessible
            accessibilityLabel={target.hexOnly ? `Cor pedida: código ${code}` : `Cor pedida: ${target.name}`}
            testID="rgb-target">
            <Text variant="bodyStrong" style={{ color: target.hexOnly && !solved ? c.text : inkOn(target.rgb) }}>
              {target.hexOnly ? code : target.name}
            </Text>
          </View>
          <Text variant="small" color="textMuted">
            Pedida
          </Text>
        </View>
        <View style={styles.swatchBox}>
          <View
            style={[styles.swatch, { borderColor: c.border, backgroundColor: hex(mine) }]}
            accessible
            accessibilityLabel={`Sua cor: ${rgbText(mine)}`}
            testID="rgb-mine">
            <Text variant="bodyStrong" style={{ color: inkOn(mine) }}>
              {hex(mine)}
            </Text>
          </View>
          <Text variant="small" color="textMuted">
            Sua mistura
          </Text>
        </View>
        <ListenButton text={spoken.rgb.target(target, code)} />
      </View>

      <View style={styles.channels}>
        {CHANNELS.map((name, i) => {
          const value = values[steps[i]];
          return (
            <View key={name} style={[styles.channel, { borderColor: c.border, backgroundColor: c.surface }]}>
              <IconButton icon={Minus} label={`${name} menos`} onPress={() => bump(i, -1)} testID={`rgb-${i}-minus`} />
              <View style={styles.channelMid}>
                <View style={styles.channelHead}>
                  <Text variant="bodyStrong">{name}</Text>
                  <Text variant="code" testID={`rgb-${i}-value`}>
                    {value} · {hex([value]).slice(1)}
                  </Text>
                </View>
                <View style={[styles.rail, { backgroundColor: c.surfaceMuted }]}>
                  <View style={[styles.fill, { width: `${(value / 255) * 100}%` as const, backgroundColor: CHANNEL_COLOR[i] }]} />
                </View>
              </View>
              <IconButton icon={Plus} label={`${name} mais`} onPress={() => bump(i, 1)} testID={`rgb-${i}-plus`} />
            </View>
          );
        })}
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  swatches: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  swatchBox: { flex: 1, alignItems: 'center', gap: space.xs },
  swatch: { width: '100%', aspectRatio: 1.4, borderRadius: radius.lg, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  channels: { gap: space.sm },
  channel: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, borderRadius: radius.md, borderWidth: 1 },
  channelMid: { flex: 1, gap: space.xs },
  channelHead: { flexDirection: 'row', justifyContent: 'space-between' },
  rail: { height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
});
