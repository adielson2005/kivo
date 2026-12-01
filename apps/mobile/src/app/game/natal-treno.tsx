import { ArrowUp, CornerUpLeft, CornerUpRight, Gift, Play, Repeat, Trash2, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Polyline, Rect } from 'react-native-svg';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { NatalStage, Stepper, useNatal } from '@/components/natal/kit';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  blockText,
  type Dir,
  fly,
  key,
  MAX_REPEAT,
  MAX_TIMES,
  type SleighBlock,
  type SleighCmd,
  type SleighLevel,
  type SleighRun,
} from '@/domain/games/natal/treno';
import { spoken } from '@/domain/spoken';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const STEP_MS = 220;
const ANGLE: Record<Dir, number> = { N: -90, L: 0, S: 90, O: 180 };
const CMDS: { cmd: SleighCmd; label: string; Icon: typeof ArrowUp }[] = [
  { cmd: 'frente', label: 'Frente', Icon: ArrowUp },
  { cmd: 'esquerda', label: 'Esquerda', Icon: CornerUpLeft },
  { cmd: 'direita', label: 'Direita', Icon: CornerUpRight },
  { cmd: 'entregar', label: 'Entregar', Icon: Gift },
];
const iconOf = (cmd: SleighCmd) => CMDS.find((c) => c.cmd === cmd)!.Icon;
const S = 20;

/**
 * Trenó Programado: o programa tem poucos blocos. Cada bloco repete o comando (×1 a ×9) e o
 * programa inteiro pode repetir. Executar mostra o voo; a falha aponta a ação que deu errado.
 */
export default function TrenoGame() {
  const run = useGameRun<SleighLevel>('natal-treno', (l) => l.maps.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<SleighLevel> }) {
  const { c } = useTheme();
  const n = useNatal();
  const map = run.level.maps[run.index];
  const [blocks, setBlocks] = useState<SleighBlock[]>([]);
  const [repeat, setRepeat] = useState(1);
  const [result, setResult] = useState<SleighRun | null>(null);
  const [shown, setShown] = useState(0);
  const [tries, setTries] = useState(0);

  const animating = result !== null && shown < result.poses.length - 1;
  const finished = result !== null && !animating;
  const solved = finished && result.outcome === 'ok';
  const pose = result ? result.poses[shown] : map.start;
  const full = blocks.length >= map.maxBlocks;
  const locked = result !== null;

  useEffect(() => {
    if (!animating) return;
    const t = setTimeout(() => setShown((s) => s + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [animating, shown]);

  useEffect(() => {
    if (!finished) return;
    if (result.outcome === 'ok') {
      haptic.success();
      run.solve();
    } else {
      haptic.error();
      run.miss();
    }
    // Só quando o voo termina; `run` muda a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  const add = (cmd: SleighCmd) => {
    if (full || locked) return;
    haptic.tap();
    setBlocks((b) => [...b, { cmd, times: 1 }]);
  };
  const setTimes = (i: number, times: number) => setBlocks((b) => b.map((x, k) => (k === i ? { ...x, times } : x)));
  const removeAt = (i: number) => {
    if (locked) return;
    haptic.tap();
    setBlocks((b) => b.filter((_, k) => k !== i));
  };

  const execute = () => {
    const outcome = fly(map, { blocks, repeat });
    if (tries === 0) run.answer(outcome.outcome === 'ok');
    setTries((t) => t + (outcome.outcome === 'ok' ? 0 : 1));
    setShown(0);
    setResult(outcome);
  };
  const retry = () => {
    setResult(null);
    setShown(0);
  };

  const t = spoken.natal.treno;
  const fail = result?.outcome;
  const footer = solved ? (
    <SolvedPanel run={run} title={t.right} body={t.solved(blocks.length, map.explanation)} />
  ) : finished ? (
    <MissPanel
      tries={tries}
      title={fail === 'crash' ? t.crash : fail === 'out' ? t.out : fail === 'miss' ? t.miss : t.short}
      body={fail === 'crash' ? t.crashBody : fail === 'out' ? t.outBody : fail === 'miss' ? t.missBody : t.shortBody}
      hint={map.hint}
      onRetry={retry}
    />
  ) : (
    <Button
      label={animating ? 'Voando…' : 'Voar'}
      leadingIcon={Play}
      onPress={execute}
      disabled={blocks.length === 0 || animating}
      testID="treno-run"
    />
  );

  const delivered = new Set((result?.deliveries ?? []).filter((d) => d.at < shown).map((d) => key(d.pos)));
  const trail = (result?.poses.slice(0, shown + 1) ?? []).map((p) => `${p.x * S + S / 2},${p.y * S + S / 2}`).join(' ');
  const W = map.cols * S;
  const H = map.rows * S;

  return (
    <GameScreen
      run={run}
      tip={t.tip}
      footer={footer}
      unit="Rota"
      summary={{
        title: 'Piloto de trenó!',
        body: 'Você usou laços para fazer muito com pouco código: repetir um bloco ou o programa inteiro é o que um for faz em Python.',
      }}>
      <NatalStage label={`Mapa de ${map.cols} por ${map.rows} casas com ${map.chimneys.length} chaminés`} testID="treno-map">
        <Svg width="100%" viewBox={`-2 -2 ${W + 4} ${H + 4}`} style={{ aspectRatio: (W + 4) / (H + 4) }}>
          {Array.from({ length: map.rows }, (_, y) =>
            Array.from({ length: map.cols }, (_, x) => (
              <Rect key={`${x}-${y}`} x={x * S + 1} y={y * S + 1} width={S - 2} height={S - 2} rx={3} fill={n.snow} opacity={0.08} />
            )),
          )}
          {trail ? <Polyline points={trail} stroke={n.gold} strokeWidth={1.4} strokeDasharray="2 2" fill="none" /> : null}
          {map.trees.map((p) => (
            <G key={`t${key(p)}`} transform={`translate(${p.x * S} ${p.y * S})`}>
              <Path d="M10 2 L17 13 H3 Z" fill={n.green} />
              <Path d="M10 6 L16 16 H4 Z" fill={n.greenDeep} />
              <Rect x={8.5} y={16} width={3} height={2.5} fill={n.wood} />
            </G>
          ))}
          {map.chimneys.map((p) => {
            const done = delivered.has(key(p));
            return (
              <G key={`c${key(p)}`} transform={`translate(${p.x * S} ${p.y * S})`}>
                <Rect x={4} y={9} width={12} height={9} fill={n.redDeep} />
                <Path d="M2 10 L10 3 L18 10 Z" fill={n.red} />
                <Path d="M2 10 L10 3 L18 10" stroke={n.snow} strokeWidth={1.2} fill="none" />
                <Rect x={13} y={3} width={3} height={5} fill={n.wood} />
                <Rect x={8} y={12} width={4} height={6} fill={done ? n.gold : n.night} />
                {done ? <Circle cx={14.5} cy={2} r={2.4} fill={n.gold} /> : null}
              </G>
            );
          })}
          <G transform={`translate(${pose.x * S + S / 2} ${pose.y * S + S / 2}) rotate(${ANGLE[pose.dir]})`}>
            <Path d="M-7 -4 H4 Q8 -4 8 0 Q8 4 4 4 H-7 Z" fill={solved ? n.gold : n.red} stroke={n.snow} strokeWidth={0.8} />
            <Path d="M-8 5.5 H6 Q9 5.5 9 3" stroke={n.gold} strokeWidth={1.2} fill="none" />
            <Rect x={-6} y={-6} width={5} height={4} rx={1} fill={n.green} />
          </G>
        </Svg>
        <Text variant="caption" color={n.onNight} testID="treno-delivered">
          Chaminés: {delivered.size} de {map.chimneys.length}
        </Text>
      </NatalStage>

      <View style={styles.head}>
        <Text variant="bodyStrong" style={styles.flex}>
          Programa
        </Text>
        <Text variant="small" color="textMuted" testID="treno-count">
          {blocks.length} de {map.maxBlocks} blocos
        </Text>
        {blocks.length > 0 && !locked ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Apagar o programa"
            onPress={() => setBlocks([])}
            hitSlop={8}
            testID="treno-clear">
            <Trash2 size={18} color={c.textMuted} />
          </Pressable>
        ) : null}
      </View>
      <View style={[styles.program, { borderColor: c.border }]}>
        <View style={styles.repeatRow}>
          <Repeat size={16} color={c.textMuted} />
          <Text variant="callout" style={styles.flex}>
            Repetir tudo
          </Text>
          <Stepper
            value={repeat}
            min={1}
            max={MAX_REPEAT}
            onChange={setRepeat}
            label="Repetir tudo"
            testID="treno-repeat"
            disabled={locked}
          />
          <Text variant="callout" color="textMuted">
            vezes
          </Text>
        </View>
        {blocks.length === 0 ? (
          <Text variant="callout" color="textMuted">
            Toque nos comandos abaixo para montar o programa.
          </Text>
        ) : (
          blocks.map((b, i) => {
            const Icon = iconOf(b.cmd);
            return (
              <View key={i} style={[styles.block, { backgroundColor: c.surface, borderColor: c.borderStrong }]} testID={`treno-block-${i}`}>
                <Text variant="small" color="textMuted">
                  {i + 1}
                </Text>
                <Icon size={16} color={c.text} />
                <Text variant="callout" style={styles.flex} accessibilityLabel={blockText(b)}>
                  {CMDS.find((x) => x.cmd === b.cmd)!.label}
                </Text>
                <Text variant="small" color="textMuted">
                  ×
                </Text>
                <Stepper
                  value={b.times}
                  min={1}
                  max={MAX_TIMES}
                  onChange={(v) => setTimes(i, v)}
                  label={`Vezes do bloco ${i + 1}`}
                  testID={`treno-times-${i}`}
                  disabled={locked}
                />
                {!locked ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Tirar o bloco ${i + 1}`}
                    onPress={() => removeAt(i)}
                    hitSlop={8}
                    testID={`treno-remove-${i}`}>
                    <X size={16} color={c.textSubtle} />
                  </Pressable>
                ) : null}
              </View>
            );
          })
        )}
      </View>

      <View style={styles.cmds}>
        {CMDS.map((b) => (
          <Pressable
            key={b.cmd}
            testID={`treno-add-${b.cmd}`}
            accessibilityRole="button"
            accessibilityLabel={`Adicionar ${b.label}`}
            disabled={full || locked}
            onPress={() => add(b.cmd)}
            style={(s) => [
              styles.cmd,
              { backgroundColor: c.surface, borderColor: c.borderStrong },
              (s.pressed || isHovered(s)) && {
                backgroundColor: c.surfacePressed,
              },
              (full || locked) && { opacity: 0.45 },
            ]}>
            <b.Icon size={20} color={c.text} />
            <Text variant="small" align="center" numberOfLines={1}>
              {b.label}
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
  program: {
    gap: space.xs,
    padding: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  repeatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingBottom: space.xs,
  },
  block: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.sm,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  cmds: { flexDirection: 'row', gap: space.sm },
  cmd: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: space.md,
    paddingHorizontal: space.xs,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
