import { ArrowUp, CornerUpLeft, CornerUpRight, Flag, Play, Trash2, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { type Command, type Dir, type RobotLevel, run as runProgram, type RunResult } from '@/domain/games/robot';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const STEP_MS = 320;
const ANGLE: Record<Dir, string> = { N: '0deg', E: '90deg', S: '180deg', W: '270deg' };
const BLOCKS: { cmd: Command; label: string; Icon: typeof ArrowUp }[] = [
  { cmd: 'F', label: 'Andar', Icon: ArrowUp },
  { cmd: 'L', label: 'Virar à esquerda', Icon: CornerUpLeft },
  { cmd: 'R', label: 'Virar à direita', Icon: CornerUpRight },
];
const blockOf = (cmd: Command) => BLOCKS.find((b) => b.cmd === cmd)!;

/**
 * Robô Programável: monta-se o programa inteiro antes de executar, como num computador de
 * verdade. Executar mostra o robô cumprindo cada comando, na ordem; se bater ou parar antes,
 * dá para ver exatamente em qual comando o plano falhou.
 */
export default function RobotGame() {
  const run = useGameRun<RobotLevel>('robot', (l) => l.maps.length);
  return <Round key={run.roundKey} run={run} />;
}

function Round({ run }: { run: GameRun<RobotLevel> }) {
  const { c } = useTheme();
  const { read } = useReading();
  const map = run.level.maps[run.item];
  const [program, setProgram] = useState<Command[]>([]);
  const [result, setResult] = useState<RunResult | null>(null);
  /** Quantos comandos o robô já cumpriu na animação (até `result.poses.length - 1`). */
  const [shown, setShown] = useState(0);
  const [tries, setTries] = useState(0);

  const animating = result !== null && shown < result.poses.length - 1;
  const finished = result !== null && !animating;
  const solved = finished && result.reached;
  const pose = result ? result.poses[shown] : map.start;
  const full = program.length >= map.maxBlocks;

  useEffect(() => {
    if (!animating) return;
    const t = setTimeout(() => setShown((s) => s + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [animating, shown]);

  useEffect(() => {
    if (!finished) return;
    if (result.reached) {
      haptic.success();
      run.solve();
    } else {
      haptic.error();
      run.miss();
    }
    // Só quando a animação termina; `run` muda a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  const add = (cmd: Command) => {
    if (full || result) return;
    haptic.tap();
    setProgram((p) => [...p, cmd]);
  };

  const removeAt = (i: number) => {
    if (result) return;
    haptic.tap();
    setProgram((p) => p.filter((_, k) => k !== i));
  };

  const execute = () => {
    const outcome = runProgram(map, program);
    if (tries === 0) run.answer(outcome.reached);
    setTries((t) => t + (outcome.reached ? 0 : 1));
    setShown(0);
    setResult(outcome);
  };

  const retry = () => {
    setResult(null);
    setShown(0);
  };

  const crashed = finished && result.crashedAt !== null;
  const footer = solved ? (
    <SolvedPanel
      run={run}
      title={spoken.robot.right}
      body={`Programa com ${program.length} ${program.length === 1 ? 'comando' : 'comandos'}. ${map.explanation}`}
    />
  ) : finished ? (
    <MissPanel
      tries={tries}
      title={crashed ? spoken.robot.crash : spoken.robot.short}
      body={crashed ? spoken.robot.crashBody : spoken.robot.shortBody}
      hint={map.hint}
      onRetry={retry}
    />
  ) : (
    <Button label={animating ? 'Executando…' : 'Executar'} leadingIcon={Play} onPress={execute} disabled={program.length === 0 || animating} testID="robot-run" />
  );

  const visited = new Set((result?.poses.slice(0, shown + 1) ?? []).map((p) => `${p.x},${p.y}`));
  return (
    <GameScreen
      run={run}
      tip={spoken.robot.tip}
      footer={footer}
      unit="Mapa"
      summary={{
        title: 'O robô obedece você!',
        body: 'Um programa é isso: comandos simples, na ordem certa, planejados antes de rodar. O computador faz exatamente o que está escrito, nem mais nem menos.',
      }}>
      <View style={[styles.grid, { borderColor: c.border, backgroundColor: c.surfaceMuted }]} accessibilityLabel={`Mapa de ${map.cols} por ${map.rows} casas`}>
        {Array.from({ length: map.rows }, (_, y) => (
          <View key={y} style={styles.row}>
            {Array.from({ length: map.cols }, (_, x) => {
              const wall = map.walls.some((w) => w.x === x && w.y === y);
              const goal = map.goal.x === x && map.goal.y === y;
              const here = pose.x === x && pose.y === y;
              const trail = visited.has(`${x},${y}`);
              return (
                <View
                  key={x}
                  style={[
                    styles.cell,
                    { backgroundColor: wall ? c.text : trail ? c.accentSoft : c.surface, borderColor: c.border },
                    goal && !here && { backgroundColor: c.successSoft },
                  ]}>
                  {here ? (
                    <View
                      testID="robot-bot"
                      accessibilityLabel={`Robô na coluna ${x + 1}, linha ${y + 1}`}
                      style={[styles.bot, { backgroundColor: solved ? c.successFill : c.accent, transform: [{ rotate: ANGLE[pose.dir] }] }]}>
                      <ArrowUp size={18} color={c.onAccent} strokeWidth={3} />
                    </View>
                  ) : goal ? (
                    <Flag size={20} color={c.success} accessibilityLabel="Chegada" />
                  ) : null}
                </View>
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.programHead}>
        <Text variant="bodyStrong" style={styles.flex}>
          Programa
        </Text>
        <Text variant="small" color="textMuted" testID="robot-count">
          {program.length} de {map.maxBlocks} blocos
        </Text>
        {program.length > 0 && !result ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Apagar o programa" onPress={() => setProgram([])} hitSlop={8} testID="robot-clear">
            <Trash2 size={18} color={c.textMuted} />
          </Pressable>
        ) : null}
      </View>
      <View style={[styles.program, { borderColor: c.border }]}>
        {program.length === 0 ? (
          <Text variant="callout" color="textMuted" style={read('callout')}>
            Toque nos blocos abaixo para montar o caminho.
          </Text>
        ) : (
          program.map((cmd, i) => {
            const b = blockOf(cmd);
            const active = result !== null && i === shown - 1;
            const failed = crashed && i === result.crashedAt;
            return (
              <Pressable
                key={i}
                testID={`robot-step-${i}`}
                accessibilityRole="button"
                accessibilityLabel={`${i + 1}: ${b.label}. Toque para tirar`}
                onPress={() => removeAt(i)}
                style={[
                  styles.step,
                  { backgroundColor: failed ? c.dangerSoft : active ? c.accentSoft : c.surface, borderColor: failed ? c.danger : c.borderStrong },
                ]}>
                <Text variant="small" color="textMuted">
                  {i + 1}
                </Text>
                <b.Icon size={16} color={c.text} />
                {!result ? <X size={12} color={c.textSubtle} /> : null}
              </Pressable>
            );
          })
        )}
      </View>

      <View style={styles.blocks}>
        {BLOCKS.map((b) => (
          <Pressable
            key={b.cmd}
            testID={`robot-add-${b.cmd}`}
            accessibilityRole="button"
            accessibilityLabel={`Adicionar ${b.label}`}
            disabled={full || result !== null}
            onPress={() => add(b.cmd)}
            style={(s) => [
              styles.block,
              { backgroundColor: c.surface, borderColor: c.borderStrong },
              (s.pressed || isHovered(s)) && { backgroundColor: c.surfacePressed },
              (full || result !== null) && { opacity: 0.45 },
            ]}>
            <b.Icon size={20} color={c.text} />
            <Text variant="small" align="center" numberOfLines={2}>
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
  grid: { alignSelf: 'center', width: '100%', maxWidth: 360, padding: 4, gap: 4, borderRadius: radius.lg, borderWidth: 1 },
  row: { flexDirection: 'row', gap: 4 },
  cell: { flex: 1, aspectRatio: 1, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  bot: { width: '70%', aspectRatio: 1, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  programHead: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  program: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, minHeight: 52, padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center' },
  step: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.sm, paddingVertical: 6, borderRadius: radius.sm, borderWidth: 1 },
  blocks: { flexDirection: 'row', gap: space.sm },
  block: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: space.md, paddingHorizontal: space.xs, borderRadius: radius.md, borderWidth: 1 },
});
