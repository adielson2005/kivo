import { Check, Power, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { ListenButton } from '@/components/learning/ListenButton';
import { NatalStage, useNatal } from '@/components/natal/kit';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { type FactoryLevel, opLabel, output, works } from '@/domain/games/natal/fabrica';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Fábrica do Duende: a pessoa monta a máquina (as peças, na ordem) e liga. Cada exemplo de
 * entrada passa pela máquina e mostra a saída que deu, ao lado da que era pedida.
 */
export default function FabricaGame() {
  const run = useGameRun<FactoryLevel>('natal-fabrica', (l) => l.machines.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<FactoryLevel> }) {
  const { c } = useTheme();
  const n = useNatal();
  const { read } = useReading();
  const m = run.level.machines[run.index];
  const [slots, setSlots] = useState<(string | null)[]>(() => Array(m.slots).fill(null));
  const [ran, setRan] = useState(false);
  const [tries, setTries] = useState(0);
  const ops = slots.filter((s): s is string => s !== null);
  const full = ops.length === m.slots;
  const ok = ran && works(ops, m.examples);
  const t = spoken.natal.fabrica;

  const put = (op: string) => {
    if (ran) return;
    const i = slots.indexOf(null);
    if (i === -1) return;
    haptic.tap();
    setSlots((s) => s.map((x, k) => (k === i ? op : x)));
  };
  const clear = (i: number) => {
    if (ran) return;
    haptic.tap();
    setSlots((s) => s.map((x, k) => (k === i ? null : x)));
  };
  const turnOn = () => {
    const right = works(ops, m.examples);
    if (tries === 0) run.answer(right);
    setRan(true);
    if (right) {
      haptic.success();
      run.solve();
    } else {
      haptic.error();
      setTries((x) => x + 1);
      run.miss();
    }
  };

  const footer = ok ? (
    <SolvedPanel run={run} title={t.right} body={m.explanation} />
  ) : ran ? (
    <MissPanel tries={tries} title={t.wrong} body={t.wrongBody} hint={m.hint} onRetry={() => setRan(false)} />
  ) : (
    <Button label="Ligar a máquina" leadingIcon={Power} onPress={turnOn} disabled={!full} testID="fabrica-run" />
  );

  return (
    <GameScreen
      run={run}
      tip={t.tip}
      footer={footer}
      unit="Máquina"
      summary={{
        title: 'Engenheiro da fábrica!',
        body: 'Você descobriu funções só olhando entradas e saídas. Programadores fazem isso o tempo todo para entender código dos outros.',
      }}>
      <View style={styles.ask}>
        <Text variant="subheading" style={[styles.flex, read('subheading')]} accessibilityRole="header" testID="fabrica-ask">
          {m.ask}
        </Text>
        <ListenButton text={t.question(m.ask, m.examples)} />
      </View>

      <NatalStage label={`Máquina com ${m.slots} ${m.slots === 1 ? 'peça' : 'peças'}`}>
        <Svg width="100%" viewBox="0 0 200 64" style={{ aspectRatio: 200 / 64 }}>
          <Rect x={0} y={50} width={200} height={6} rx={3} fill={n.wood} />
          {[12, 40, 68, 132, 160, 188].map((x) => (
            <Circle key={x} cx={x} cy={53} r={2} fill={n.snow} opacity={0.5} />
          ))}
          <Rect x={70} y={6} width={60} height={42} rx={8} fill={n.red} />
          <Rect x={76} y={12} width={48} height={16} rx={4} fill={n.night} opacity={0.6} />
          <Path d="M70 20 H60 M130 20 H140" stroke={n.gold} strokeWidth={3} />
          <G transform="translate(100 38)">
            <Circle r={7} fill={n.gold} />
            <Circle r={3} fill={n.redDeep} />
          </G>
          <G transform="translate(18 30)">
            <Rect width={20} height={18} rx={3} fill={n.green} />
            <Rect x={8} width={4} height={18} fill={n.gold} />
          </G>
          <G transform="translate(162 30)">
            <Rect width={20} height={18} rx={3} fill={n.blue} />
            <Rect x={8} width={4} height={18} fill={n.snow} />
          </G>
        </Svg>
        <View style={styles.slots}>
          {slots.map((op, i) => (
            <Pressable
              key={i}
              testID={`fabrica-slot-${i}`}
              accessibilityRole="button"
              accessibilityLabel={op ? `Peça ${i + 1}: ${opLabel(op)}. Toque para tirar` : `Peça ${i + 1}: vazia`}
              onPress={() => op && clear(i)}
              style={[
                styles.slot,
                {
                  borderColor: op ? n.gold : n.snow,
                  backgroundColor: op ? n.gold : 'transparent',
                },
              ]}>
              <Text variant="heading" color={op ? n.night : n.onNight}>
                {op ? opLabel(op) : '?'}
              </Text>
              {op && !ran ? <X size={12} color={n.night} /> : null}
            </Pressable>
          ))}
        </View>
      </NatalStage>

      <View style={styles.palette}>
        {m.palette.map((op) => (
          <Pressable
            key={op}
            testID={`fabrica-op-${op}`}
            accessibilityRole="button"
            accessibilityLabel={`Peça ${opLabel(op)}`}
            disabled={full || ran}
            onPress={() => put(op)}
            style={(s) => [
              styles.op,
              {
                borderColor: c.borderStrong,
                backgroundColor: s.pressed || isHovered(s) ? c.surfacePressed : c.surface,
              },
              (full || ran) && { opacity: 0.45 },
            ]}>
            <Text variant="heading">{opLabel(op)}</Text>
          </Pressable>
        ))}
      </View>

      <View style={[styles.table, { borderColor: c.border }]}>
        <View style={[styles.row, { backgroundColor: c.surfaceMuted }]}>
          <Text variant="small" color="textMuted" style={styles.cell}>
            Entra
          </Text>
          <Text variant="small" color="textMuted" style={styles.cell}>
            Precisa sair
          </Text>
          <Text variant="small" color="textMuted" style={styles.cell}>
            Sua máquina
          </Text>
        </View>
        {m.examples.map((e, i) => {
          const got = ran ? output(ops, e.input) : null;
          const good = got === e.output;
          return (
            <View key={i} style={[styles.row, { borderTopColor: c.border }]}>
              <Text variant="bodyStrong" style={styles.cell}>
                {e.input}
              </Text>
              <Text variant="bodyStrong" style={styles.cell}>
                {e.output}
              </Text>
              <View style={[styles.cell, styles.got]} testID={`fabrica-out-${i}`}>
                {ran ? (
                  <>
                    <Text variant="bodyStrong" color={good ? c.success : c.danger}>
                      {got === null ? 'travou' : got}
                    </Text>
                    {good ? <Check size={16} color={c.success} /> : <X size={16} color={c.danger} />}
                  </>
                ) : (
                  <Text variant="bodyStrong" color="textSubtle">
                    —
                  </Text>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </GameScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  slots: { flexDirection: 'row', justifyContent: 'center', gap: space.sm },
  slot: {
    minWidth: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: radius.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
  },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  op: {
    minWidth: 64,
    alignItems: 'center',
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  table: { borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'transparent',
  },
  cell: { flex: 1 },
  got: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
