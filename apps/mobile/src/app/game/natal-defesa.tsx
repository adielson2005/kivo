import { Cookie, FastForward, Gauge, Play, Plus, Snowflake, Sparkles, Trash2 } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { type LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming, ZoomIn, ZoomOut } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { CodeBlock } from '@/components/learning/CodeBlock';
import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { Mascot } from '@/components/mascot/Mascot';
import { useNatal } from '@/components/natal/kit';
import { ElfTower, SleighTeam, SnowBot, VillageTree } from '@/components/natal/saga/Characters';
import { Cutscene, FallingSnow, FloatText, useFloats, useInstant } from '@/components/natal/saga/kit';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  type Ammo,
  AMMO_INFO,
  build,
  COLS,
  COND_TEXT,
  type Cond,
  defaultRule,
  type DefenseLevel,
  demolish,
  FOE_INFO,
  type Foe,
  type Priority,
  PRIORITY_TEXT,
  pulse,
  ROWS,
  type Rule,
  ruleCode,
  runWave,
  setRule,
  type Sim,
  type SimEvent,
  startDefense,
  startWave,
  tick,
  TOWER_COST,
  waveCount,
} from '@/domain/games/natal/defesa';
import { spoken } from '@/domain/spoken';
import { haptic } from '@/lib/haptics';
import { playSfx } from '@/lib/sounds';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Cerco à Vila do Noel: a pessoa constrói torres-elfo e escreve a regra de cada uma (em quem
 * mirar, SE/SENÃO da munição). Depois solta a onda e vê o programa rodar.
 */
export default function DefesaGame() {
  const run = useGameRun<DefenseLevel>('natal-defesa', () => 1);
  return <Round key={run.roundKey} run={run} />;
}

const SPEED = { normal: 420, fast: 170 } as const;

type Stage = 'intro' | 'play' | 'outro' | 'done' | 'lost';

function Round({ run }: { run: GameRun<DefenseLevel> }) {
  const { c } = useTheme();
  const n = useNatal();
  const t = spoken.natal.defesa;
  const level = run.level;
  const finale = run.levelIndex === run.levels.length - 1;
  const instant = useInstant();
  const [stage, setStage] = useState<Stage>(level.intro.length ? 'intro' : 'play');
  const [sim, setSim] = useState<Sim>(() => startDefense(level));
  const [selected, setSelected] = useState<number | null>(null);
  const [fast, setFast] = useState(false);
  const [message, setMessage] = useState(t.plan);
  const [tries, setTries] = useState(0);
  const [shots, setShots] = useState<{ id: number; from: number; to: string; ammo: Ammo }[]>([]);
  const [pulseN, setPulseN] = useState(0);
  const [width, setWidth] = useState(0);
  const taught = useRef(new Set<string>());
  const floats = useFloats();
  const shotSeq = useRef(0);
  const simRef = useRef(sim);
  /** Muda a simulação (o ref guarda a mais nova para o relógio da onda). */
  const commit = (next: Sim) => {
    simRef.current = next;
    setSim(next);
  };

  const cell = width > 0 ? Math.floor(width / COLS) : 0;
  const ms = fast ? SPEED.fast : SPEED.normal;

  const end = (after: Sim) => {
    if (after.status === 'won') {
      haptic.success();
      playSfx('victory', 0.7);
      if (tries === 0) run.answer(true);
      setStage(level.outro.length ? 'outro' : 'done');
      if (!level.outro.length) run.solve();
    } else if (after.status === 'lost') {
      haptic.error();
      playSfx('lose');
      if (tries === 0) run.answer(false);
      setTries((x) => x + 1);
      run.miss();
      setStage('lost');
    }
  };

  const react = (events: SimEvent[], after: Sim, animate: boolean) => {
    let shot = false;
    let choc = false;
    const newShots: typeof shots = [];
    for (const ev of events) {
      switch (ev.type) {
        case 'shot':
          shot = true;
          if (ev.ammo === 'chocolate') choc = true;
          if (animate) newShots.push({ id: ++shotSeq.current, from: ev.slot, to: ev.uid, ammo: ev.ammo });
          if (ev.damage > 0 && animate) floats.add(ev.uid, `-${ev.damage}`, ev.ammo === 'chocolate' ? '#FFB27A' : '#FFFFFF');
          break;
        case 'noEffect':
          if (animate) floats.add(ev.uid, '0', '#BFE6FF');
          if (!taught.current.has('noEffect')) {
            taught.current.add('noEffect');
            setMessage(t.noEffect);
          }
          break;
        case 'freeze':
          playSfx('bell', 0.35);
          if (animate) floats.add(ev.uid, 'congelou!', '#9FD8FF');
          break;
        case 'defeat':
          playSfx('defeat', 0.5);
          if (ev.reward) setMessage(t.defeat(FOE_INFO[ev.kind].name, ev.reward));
          if (ev.kind === 'colosso') playSfx('boss', 0.8);
          break;
        case 'escape':
          playSfx('life', 0.7);
          haptic.error();
          setMessage(t.escape(FOE_INFO[ev.kind].name));
          break;
        case 'spawn':
          if (ev.kind === 'colosso') {
            playSfx('boss', 0.8);
            setMessage(t.boss);
          }
          break;
        case 'split':
          playSfx('boss', 0.6);
          setMessage(t.split);
          break;
        case 'pulse':
          playSfx('heal', 0.7);
          setPulseN((x) => x + 1);
          setMessage(t.pulse);
          break;
        case 'waveCleared':
          playSfx('bell', 0.6);
          setMessage(t.waveCleared(ev.wave, level.waves.length, ev.bonus));
          break;
        case 'won':
        case 'lost':
          break;
      }
    }
    if (shot) playSfx(choc ? 'hit' : 'snowball', 0.3);
    if (newShots.length) setShots(newShots);
    if (after.status === 'won' || after.status === 'lost') end(after);
  };

  // A onda anda sozinha, um passo por vez.
  useEffect(() => {
    if (stage !== 'play' || sim.status !== 'running') return;
    const id = setInterval(() => {
      const r = tick(simRef.current, level);
      commit(r.sim);
      react(r.events, r.sim, !instant);
    }, ms);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, sim.status, ms, level, instant]);

  const startNext = () => {
    haptic.tap();
    setSelected(null);
    const next = startWave(sim, level);
    commit(next);
    playSfx('bell', 0.5);
    setMessage(t.waveStart(next.wave + 1, level.waves.length));
  };

  const skip = () => {
    haptic.tap();
    const r = runWave(simRef.current, level);
    commit(r.sim);
    react(r.events, r.sim, false);
  };

  const firePulse = () => {
    const r = pulse(simRef.current);
    if (!r.events.length) return;
    haptic.success();
    commit(r.sim);
    react(r.events, r.sim, !instant);
  };

  const retry = () => {
    const fresh = startDefense(level);
    commit(fresh);
    setSelected(null);
    setMessage(t.plan);
    setStage('play');
  };

  const tapSlot = (i: number) => {
    if (sim.status !== 'planning') return;
    haptic.tap();
    setSelected(selected === i ? null : i);
  };

  if (stage === 'intro' || stage === 'outro') {
    return (
      <GameScreen run={run} tip={t.tip} summary={t.summary}>
        <Cutscene
          key={stage}
          lines={stage === 'intro' ? level.intro : level.outro}
          ending={stage === 'outro' && finale}
          doneLabel={stage === 'intro' ? 'Defender a vila!' : 'Continuar'}
          testID={`defesa-${stage}`}
          onDone={() => {
            if (stage === 'intro') setStage('play');
            else {
              setStage('done');
              run.solve();
            }
          }}
        />
      </GameScreen>
    );
  }

  const planning = sim.status === 'planning';
  const tower = selected !== null ? sim.towers.find((x) => x.slot === selected) : undefined;
  const nextWave = level.waves[sim.wave] ?? [];

  const footer =
    stage === 'done' ? (
      <SolvedPanel run={run} title={t.right} body={level.explanation} />
    ) : stage === 'lost' ? (
      <MissPanel tries={tries} title={t.wrong} body={t.wrongBody} hint={level.hint} onRetry={retry} />
    ) : planning ? (
      <Button
        label={`Soltar a onda ${sim.wave + 1} de ${level.waves.length}`}
        leadingIcon={Play}
        onPress={startNext}
        disabled={sim.towers.length === 0}
        testID="defesa-start-wave"
      />
    ) : (
      <View style={styles.runRow}>
        <Button
          label={sim.pulseReady ? 'Pulso de Natal' : 'Pulso usado'}
          leadingIcon={Sparkles}
          onPress={firePulse}
          disabled={!sim.pulseReady || sim.foes.length === 0}
          block={false}
          style={styles.flex}
          testID="defesa-pulse"
        />
        <Button
          label={fast ? '1x' : '2x'}
          variant="outline"
          leadingIcon={Gauge}
          onPress={() => setFast((f) => !f)}
          block={false}
          accessibilityLabel={fast ? 'Velocidade normal' : 'Acelerar'}
          testID="defesa-speed"
        />
        <Button
          label="Fim"
          variant="outline"
          leadingIcon={FastForward}
          onPress={skip}
          block={false}
          accessibilityLabel="Pular para o fim da onda"
          testID="defesa-skip"
        />
      </View>
    );

  return (
    <GameScreen run={run} tip={t.tip} summary={t.summary} footer={footer}>
      <View style={styles.hud}>
        <View style={styles.hudItem} accessibilityLabel={`${sim.lives} luzes acesas na árvore`} testID="defesa-lives">
          <VillageTree lights={sim.lives} total={level.lives} size={34} />
          <Text variant="bodyStrong">{sim.lives}</Text>
        </View>
        <View style={styles.hudItem} accessibilityLabel={`${sim.cookies} biscoitos`} testID="defesa-cookies">
          <Cookie size={20} color={n.wood} />
          <Text variant="bodyStrong">{sim.cookies}</Text>
        </View>
        <Text variant="small" color="textMuted" style={styles.flex} align="right">
          {planning ? `Planejando a onda ${sim.wave + 1} de ${level.waves.length}` : `Onda ${sim.wave + 1} de ${level.waves.length}`}
        </Text>
      </View>

      <View
        style={[styles.board, { height: cell > 0 ? cell * ROWS : 260, backgroundColor: n.night }]}
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
        accessibilityLabel={`Mapa da vila: ${sim.towers.length} torres, ${sim.foes.length} robôs na trilha`}
        testID="defesa-board">
        {cell > 0 ? (
          <>
            <Ground level={level} cell={cell} />
            <FallingSnow height={cell * ROWS} />
            {level.map.slots.map((slot, i) => {
              const tw = sim.towers.find((x) => x.slot === i);
              return (
                <Pressable
                  key={i}
                  onPress={() => tapSlot(i)}
                  disabled={!planning}
                  accessibilityRole="button"
                  accessibilityLabel={tw ? `Torre ${i + 1}: ${ruleLabel(tw.rule)}` : `Vaga ${i + 1}, vazia`}
                  testID={`defesa-slot-${i}`}
                  style={[
                    styles.slot,
                    { left: slot[0] * cell, top: slot[1] * cell, width: cell, height: cell },
                    selected === i ? { borderColor: n.gold, backgroundColor: 'rgba(242,179,61,0.25)' } : null,
                  ]}>
                  {tw ? (
                    <TowerView rule={tw.rule} size={cell * 0.92} firing={shots.some((s) => s.from === i)} />
                  ) : planning ? (
                    <View style={[styles.empty, { borderColor: n.snow }]}>
                      <Plus size={16} color={n.snow} />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
            {sim.foes.map((f) => (
              <FoeView key={f.uid} foe={f} level={level} cell={cell} ms={instant ? 0 : ms} floats={floats.at(f.uid)} />
            ))}
            {!instant
              ? shots.map((s) => {
                  const from = level.map.slots[s.from];
                  const foe = sim.foes.find((f) => f.uid === s.to);
                  const at = foe ? level.map.path[Math.min(foe.pos, level.map.path.length - 1)] : undefined;
                  return from && at ? <Projectile key={s.id} from={from} to={at} cell={cell} ammo={s.ammo} ms={Math.min(ms, 220)} /> : null;
                })
              : null}
            <PulseRing n={pulseN} />
          </>
        ) : null}
      </View>

      <View style={[styles.message, { backgroundColor: c.surface, borderColor: c.border }]} accessibilityLiveRegion="polite">
        <Mascot
          pose={pulseN > 0 && !planning ? 'celebrate' : planning ? 'think' : 'point'}
          size={54}
          hat
          animate={false}
          interactive={false}
          motion={!instant}
        />
        <Text variant="small" style={styles.flex} testID="defesa-message">
          {message}
        </Text>
      </View>

      {planning && stage === 'play' ? (
        <>
          {selected !== null && !tower ? (
            <View style={[styles.panel, { backgroundColor: c.surface, borderColor: c.border }]}>
              <Text variant="bodyStrong">{`Vaga ${selected + 1}`}</Text>
              <Text variant="small" color="textMuted">
                {t.buildAbout}
              </Text>
              <Button
                label={`Construir torre-elfo (${TOWER_COST} biscoitos)`}
                leadingIcon={Plus}
                disabled={sim.cookies < TOWER_COST}
                onPress={() => {
                  haptic.success();
                  playSfx('bell', 0.4);
                  commit(build(sim, selected, defaultRule(level)));
                }}
                testID="defesa-build"
              />
            </View>
          ) : null}
          {tower ? (
            <RuleEditor
              level={level}
              rule={tower.rule}
              index={tower.slot}
              onChange={(rule) => commit(setRule(sim, tower.slot, rule))}
              onRemove={() => {
                haptic.tap();
                commit(demolish(sim, tower.slot));
                setSelected(null);
              }}
            />
          ) : null}
          {selected === null ? <WavePreview wave={nextWave} index={sim.wave} total={level.waves.length} /> : null}
          <AmmoLegend ammo={level.ammo} />
        </>
      ) : null}
    </GameScreen>
  );
}

const ruleLabel = (r: Rule) =>
  `mira ${PRIORITY_TEXT[r.target]}; se ${COND_TEXT[r.cond]}, ${AMMO_INFO[r.then].name}; senão, ${AMMO_INFO[r.else].name}`;

const AMMO_COLOR: Record<Ammo, string> = { bola: '#FFFFFF', chocolate: '#7B4A2A', sino: '#F2B33D' };

/* ---------- Tabuleiro ---------- */

function Ground({ level, cell }: { level: DefenseLevel; cell: number }) {
  const n = useNatal();
  const { path } = level.map;
  const start = path[0]!;
  const last = path[path.length - 1]!;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={cell * COLS} height={cell * ROWS}>
        {Array.from({ length: COLS * ROWS }, (_, i) => {
          const x = i % COLS;
          const y = Math.floor(i / COLS);
          return (x + y) % 2 === 0 ? (
            <Rect key={i} x={x * cell} y={y * cell} width={cell} height={cell} fill="#FFFFFF" opacity={0.03} />
          ) : null;
        })}
        {path.map(([x, y], i) => (
          <Rect
            key={`p${i}`}
            x={x * cell + 2}
            y={y * cell + 2}
            width={cell - 4}
            height={cell - 4}
            rx={cell * 0.25}
            fill={n.snow}
            opacity={0.85}
          />
        ))}
        {path.slice(1).map(([x, y], i) => {
          const [px, py] = path[i]!;
          return (
            <Path
              key={`a${i}`}
              d={`M${px * cell + cell / 2} ${py * cell + cell / 2} L${x * cell + cell / 2} ${y * cell + cell / 2}`}
              stroke="#BFD3EA"
              strokeWidth={3}
              strokeDasharray="4 6"
            />
          );
        })}
        <Circle cx={start[0] * cell + cell / 2} cy={start[1] * cell + cell / 2} r={cell * 0.38} fill="#8C5CF6" opacity={0.75} />
        <Circle cx={start[0] * cell + cell / 2} cy={start[1] * cell + cell / 2} r={cell * 0.2} fill="#3DE0F5" opacity={0.8} />
      </Svg>
      <View style={[styles.goal, { left: last[0] * cell, top: last[1] * cell, width: cell, height: cell }]}>
        <SleighTeam width={cell * 1.1} />
      </View>
    </View>
  );
}

function TowerView({ rule, size, firing }: { rule: Rule; size: number; firing: boolean }) {
  const kick = useSharedValue(1);
  useEffect(() => {
    if (firing) kick.value = withSequence(withTiming(1.12, { duration: 80 }), withTiming(1, { duration: 140 }));
  }, [firing, kick]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: kick.value }] }));
  return (
    <Animated.View entering={ZoomIn.duration(220)} style={style}>
      <ElfTower size={size} color={AMMO_COLOR[rule.then]} />
    </Animated.View>
  );
}

function FoeView({
  foe,
  level,
  cell,
  ms,
  floats,
}: {
  foe: Foe;
  level: DefenseLevel;
  cell: number;
  ms: number;
  floats: { id: number; text: string; color: string }[];
}) {
  const n = useNatal();
  const { path } = level.map;
  const at = path[Math.min(foe.pos, path.length - 1)]!;
  // Vários na mesma casa: um pequeno deslocamento para não ficarem um em cima do outro.
  const jitter = ((Number(foe.uid.slice(1)) % 3) - 1) * cell * 0.12;
  const x = useSharedValue(at[0] * cell + jitter);
  const y = useSharedValue(at[1] * cell);
  useEffect(() => {
    const tx = at[0] * cell + jitter;
    const ty = at[1] * cell;
    if (ms === 0) {
      x.value = tx;
      y.value = ty;
    } else {
      x.value = withTiming(tx, { duration: ms * 0.9, easing: Easing.linear });
      y.value = withTiming(ty, { duration: ms * 0.9, easing: Easing.linear });
    }
  }, [at, cell, jitter, ms, x, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }] }));
  const info = FOE_INFO[foe.kind];
  const big = info.boss ? 1.5 : 0.86;
  return (
    <Animated.View
      entering={ZoomIn.duration(200)}
      exiting={ZoomOut.duration(200)}
      pointerEvents="none"
      style={[styles.foe, { width: cell, height: cell }, style]}
      testID={`defesa-foe-${foe.kind}`}>
      <View style={[styles.foeHp, { width: cell * 0.8 }]}>
        <View style={{ width: `${(foe.hp / foe.maxHp) * 100}%`, height: '100%', backgroundColor: n.red, borderRadius: 2 }} />
      </View>
      <View style={info.boss ? { marginTop: -cell * 0.4 } : null}>
        <SnowBot kind={foe.kind} size={cell * big} />
      </View>
      {foe.frozen > 0 ? (
        <View style={styles.frozen}>
          <Snowflake size={14} color="#9FD8FF" />
        </View>
      ) : null}
      {floats.map((f) => (
        <FloatText key={f.id} text={f.text} color={f.color} />
      ))}
    </Animated.View>
  );
}

function Projectile({
  from,
  to,
  cell,
  ammo,
  ms,
}: {
  from: readonly [number, number];
  to: readonly [number, number];
  cell: number;
  ammo: Ammo;
  ms: number;
}) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: ms, easing: Easing.out(Easing.quad) });
  }, [ms, p]);
  const fx = from[0] * cell + cell / 2 - 5;
  const fy = from[1] * cell + cell / 2 - 5;
  const tx = to[0] * cell + cell / 2 - 5;
  const ty = to[1] * cell + cell / 2 - 5;
  const style = useAnimatedStyle(() => ({
    opacity: p.value < 1 ? 1 : 0,
    transform: [
      { translateX: fx + (tx - fx) * p.value },
      { translateY: fy + (ty - fy) * p.value - Math.sin(p.value * Math.PI) * cell * 0.3 },
    ],
  }));
  return <Animated.View pointerEvents="none" style={[styles.ball, { backgroundColor: AMMO_COLOR[ammo] }, style]} />;
}

function PulseRing({ n }: { n: number }) {
  const s = useSharedValue(0);
  const o = useSharedValue(0);
  useEffect(() => {
    if (n === 0) return;
    s.value = 0.2;
    o.value = 0.9;
    s.value = withTiming(2.2, { duration: 650, easing: Easing.out(Easing.quad) });
    o.value = withTiming(0, { duration: 650 });
  }, [n, o, s]);
  const style = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: s.value }] }));
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
      <Animated.View style={[styles.ring, style]} />
    </View>
  );
}

/* ---------- Painéis ---------- */

function Choice<T extends string>({
  options,
  value,
  label,
  onPick,
  testID,
}: {
  options: readonly T[];
  value: T;
  label: (o: T) => string;
  onPick: (o: T) => void;
  testID: string;
}) {
  const { c } = useTheme();
  const n = useNatal();
  return (
    <View style={styles.choices}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable
            key={o}
            onPress={() => {
              haptic.tap();
              onPick(o);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            testID={`${testID}-${o}`}
            style={[styles.choice, { borderColor: on ? n.green : c.border, backgroundColor: on ? c.successSoft : c.surface }]}>
            <Text variant="small" style={on ? styles.bold : null}>
              {label(o)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function RuleEditor({
  level,
  rule,
  index,
  onChange,
  onRemove,
}: {
  level: DefenseLevel;
  rule: Rule;
  index: number;
  onChange: (r: Rule) => void;
  onRemove: () => void;
}) {
  const { c } = useTheme();
  const n = useNatal();
  const ammoName = (a: Ammo) => AMMO_INFO[a].name;
  return (
    <View style={[styles.panel, { backgroundColor: c.surface, borderColor: n.green }]} testID="defesa-rule">
      <Text variant="bodyStrong">{`Programa da torre ${index + 1}`}</Text>
      <Text variant="small" color="textMuted">
        Mirar em
      </Text>
      <Choice<Priority>
        options={level.priorities}
        value={rule.target}
        label={(p) => PRIORITY_TEXT[p]}
        onPick={(p) => onChange({ ...rule, target: p })}
        testID="defesa-target"
      />
      <Text variant="small" style={[styles.keyword, { color: n.blue }]}>
        SE
      </Text>
      <Choice<Cond>
        options={level.conds}
        value={rule.cond}
        label={(x) => COND_TEXT[x]}
        onPick={(x) => onChange({ ...rule, cond: x })}
        testID="defesa-cond"
      />
      <Text variant="small" style={[styles.keyword, { color: n.green }]}>
        ENTÃO
      </Text>
      <Choice<Ammo>
        options={level.ammo}
        value={rule.then}
        label={ammoName}
        onPick={(x) => onChange({ ...rule, then: x })}
        testID="defesa-then"
      />
      <Text variant="small" style={[styles.keyword, { color: n.red }]}>
        SENÃO
      </Text>
      <Choice<Ammo>
        options={level.ammo}
        value={rule.else}
        label={ammoName}
        onPick={(x) => onChange({ ...rule, else: x })}
        testID="defesa-else"
      />
      <CodeBlock lines={ruleCode(rule)} lang="python" caption="O programa que a torre roda" testID="defesa-code" />
      <Button
        label={`Desmontar (+${TOWER_COST} biscoitos)`}
        variant="quiet"
        leadingIcon={Trash2}
        onPress={onRemove}
        testID="defesa-remove"
      />
    </View>
  );
}

function WavePreview({ wave, index, total }: { wave: readonly string[]; index: number; total: number }) {
  const { c } = useTheme();
  const counts = waveCount(wave as never);
  return (
    <View style={[styles.panel, { backgroundColor: c.surface, borderColor: c.border }]} testID="defesa-wave-preview">
      <Text variant="bodyStrong">{`Vem aí: onda ${index + 1} de ${total}`}</Text>
      <View style={styles.preview}>
        {counts.map(({ kind, count }) => {
          const info = FOE_INFO[kind];
          const tags = [info.armored ? 'blindado' : null, info.fast ? 'rápido' : null, info.boss ? 'chefe' : null]
            .filter(Boolean)
            .join(', ');
          return (
            <View key={kind} style={styles.previewItem}>
              <SnowBot kind={kind} size={40} />
              <Text variant="small" style={styles.bold}>{`${count}× ${info.name}`}</Text>
              <Text variant="small" color="textMuted">{`${info.hp} de vida${tags ? ` · ${tags}` : ''}`}</Text>
            </View>
          );
        })}
      </View>
      <Text variant="small" color="textMuted">
        Toque numa vaga do mapa para construir uma torre ou mudar o programa dela.
      </Text>
    </View>
  );
}

function AmmoLegend({ ammo }: { ammo: readonly Ammo[] }) {
  const { c } = useTheme();
  return (
    <View style={styles.legend}>
      {ammo.map((a) => (
        <View key={a} style={[styles.legendItem, { borderColor: c.border }]}>
          <View style={[styles.dot, { backgroundColor: AMMO_COLOR[a] }]} />
          <View style={styles.flex}>
            <Text variant="small" style={styles.bold}>
              {AMMO_INFO[a].name}
            </Text>
            <Text variant="small" color="textMuted">
              {AMMO_INFO[a].about}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  center: { alignItems: 'center', justifyContent: 'center' },
  hud: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  hudItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  board: { width: '100%', borderRadius: radius.lg, overflow: 'hidden' },
  slot: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  empty: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.8,
  },
  goal: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  foe: { position: 'absolute', left: 0, top: 0, alignItems: 'center', justifyContent: 'center' },
  foeHp: { position: 'absolute', top: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(0,0,0,0.35)', overflow: 'hidden', zIndex: 2 },
  frozen: { position: 'absolute', right: 2, bottom: 2 },
  ball: { position: 'absolute', left: 0, top: 0, width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: 'rgba(0,0,0,0.25)' },
  ring: { width: 160, height: 160, borderRadius: 80, borderWidth: 6, borderColor: '#F2B33D' },
  message: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    minHeight: 56,
  },
  runRow: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  panel: { borderWidth: 2, borderRadius: radius.lg, padding: space.md, gap: space.sm },
  keyword: { fontWeight: '800', letterSpacing: 1 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  choice: { borderWidth: 2, borderRadius: radius.full, paddingHorizontal: space.md, paddingVertical: space.xs },
  preview: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  previewItem: { alignItems: 'center', width: 96 },
  legend: { gap: space.xs },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: 1, borderRadius: radius.md, padding: space.sm },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1, borderColor: 'rgba(0,0,0,0.3)' },
});
