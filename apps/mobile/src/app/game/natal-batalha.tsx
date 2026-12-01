import {
  Bug,
  CloudLightning,
  DatabaseBackup,
  Hourglass,
  KeyRound,
  Lock,
  type LucideIcon,
  Mail,
  RefreshCw,
  ScanSearch,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Swords,
  Unlock,
  Zap,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { type LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
  ZoomOut,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { GameScreen, MissPanel, SolvedPanel, useGameRun, type GameRun } from '@/components/learning/GameShell';
import { Mascot } from '@/components/mascot/Mascot';
import { useNatal } from '@/components/natal/kit';
import { EnemySprite } from '@/components/natal/saga/Characters';
import { Cutscene, FallingSnow, FloatText, type Pulse, useFloats, usePlayback } from '@/components/natal/saga/kit';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  type BattleEvent,
  type BattleLevel,
  type BattleState,
  blockedBy,
  castSkill,
  endTurn,
  type Enemy,
  enemyName,
  eventText,
  type Intent,
  intentOf,
  intentText,
  KIVO_HP,
  type Place,
  SKILL_INFO,
  type SkillId,
  startBattle,
  type Step,
  turnsToOpen,
} from '@/domain/games/natal/batalha';
import { spoken } from '@/domain/spoken';
import { haptic } from '@/lib/haptics';
import { playSfx, type Sfx } from '@/lib/sounds';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Kivo e o Vírus da Nevasca: a batalha por turnos. Cada luta tem cena de abertura, combate
 * (habilidades de segurança contra os vírus do Barão Glitch) e cena de vitória.
 * As lutas seguem a ordem da história (não são sorteadas).
 */
export default function BatalhaGame() {
  const run = useGameRun<BattleLevel>('natal-batalha', (l) => l.battles.length);
  return <Round key={run.roundKey} run={run} />;
}

const SKILL_ICONS: Record<SkillId, LucideIcon> = {
  raio: Zap,
  antivirus: Bug,
  firewall: Shield,
  checar: Mail,
  doisfatores: KeyRound,
  escanear: ScanSearch,
  atualizar: RefreshCw,
  backup: DatabaseBackup,
};

const SKILL_SFX: Record<SkillId, Sfx> = {
  raio: 'zap',
  antivirus: 'zap',
  firewall: 'shield',
  checar: 'reveal',
  doisfatores: 'shield',
  escanear: 'reveal',
  atualizar: 'heal',
  backup: 'heal',
};

const GAP: Partial<Record<BattleEvent['type'], number>> = {
  skill: 280,
  damage: 380,
  act: 420,
  hurt: 380,
  blocked: 340,
  phase: 700,
  lock: 500,
  turn: 120,
};

type Stage = 'intro' | 'fight' | 'outro' | 'done' | 'lost';

function Round({ run }: { run: GameRun<BattleLevel> }) {
  const { c } = useTheme();
  const n = useNatal();
  const t = spoken.natal.batalha;
  // A história tem ordem: a luta da vez é a do item, não a sorteada.
  const battle = run.level.battles[run.item]!;
  const finale = run.lastItem && run.levelIndex === run.levels.length - 1;
  const [stage, setStage] = useState<Stage>(battle.intro.length ? 'intro' : 'fight');
  const [state, setState] = useState<BattleState>(() => startBattle(run.level, battle));
  const [shown, setShown] = useState<BattleState>(state);
  const [aiming, setAiming] = useState<SkillId | null>(null);
  const [message, setMessage] = useState(t.start);
  const [tries, setTries] = useState(0);
  const [pulses, setPulses] = useState<Record<string, Pulse>>({});
  const [shot, setShot] = useState<{ n: number; toY: number; color: string } | null>(null);
  const [flash, setFlash] = useState(0);
  const [stageH, setStageH] = useState(0);
  const [stageW, setStageW] = useState(0);
  const enemyY = useRef<Record<string, number>>({});
  const names = useRef<Record<string, string>>({});
  const floats = useFloats();
  const playback = usePlayback();
  const seq = useRef(0);

  useEffect(() => {
    for (const e of shown.enemies) names.current[e.uid] = enemyName(e);
  }, [shown]);

  const pulse = (who: string, kind: string) => setPulses((p) => ({ ...p, [who]: { kind, n: ++seq.current } }));

  const showStep = ({ event: ev, state: after }: Step) => {
    setMessage(eventText(ev, after, names.current));
    setShown(after);
    switch (ev.type) {
      case 'skill':
        playSfx(SKILL_SFX[ev.skill]);
        pulse('kivo', 'attack');
        if (ev.target)
          setShot({ n: ++seq.current, toY: enemyY.current[ev.target] ?? stageH / 2, color: ev.skill === 'antivirus' ? n.green : n.gold });
        break;
      case 'damage':
        playSfx('hit');
        pulse(ev.uid, 'hit');
        if (ev.absorbed) floats.add(ev.uid, `gelo -${ev.absorbed}`, '#BFE6FF');
        if (ev.amount) floats.add(ev.uid, `-${ev.amount}`, n.gold);
        break;
      case 'immune':
        playSfx('shield', 0.4);
        pulse(ev.uid, 'hit');
        floats.add(ev.uid, 'Imune!', '#BFE6FF');
        break;
      case 'reveal':
        pulse(ev.uid, 'reveal');
        floats.add(ev.uid, 'Revelado!', n.gold);
        break;
      case 'defeat':
        playSfx('defeat');
        break;
      case 'heal':
        floats.add('kivo', `+${ev.amount}`, n.green);
        break;
      case 'act':
        pulse(ev.uid, 'act');
        if (ev.intent.kind === 'atacar' || ev.intent.kind === 'senha')
          playSfx(after.enemies.find((e) => e.uid === ev.uid)?.kind === 'glitch' ? 'boss' : 'enemy');
        break;
      case 'hurt':
        playSfx('hit');
        haptic.error();
        pulse('kivo', 'hurt');
        floats.add('kivo', `-${ev.amount}`, n.red);
        break;
      case 'blocked':
        playSfx('shield');
        floats.add('kivo', 'Bloqueado!', '#9FD8FF');
        break;
      case 'spawn':
        playSfx('enemy', 0.4);
        break;
      case 'steal':
        floats.add('kivo', `-${ev.amount} energia`, n.gold);
        break;
      case 'guarded':
        playSfx('shield', 0.5);
        floats.add('kivo', '2FA!', n.green);
        break;
      case 'lock':
        playSfx('boss');
        floats.add('kivo', 'Trancado!', n.red);
        break;
      case 'breach':
        floats.add('kivo', 'Brecha!', n.red);
        break;
      case 'phase':
        playSfx('boss', 0.8);
        setFlash((f) => f + 1);
        pulse(ev.uid, 'reveal');
        break;
      case 'won':
      case 'lost':
      case 'turn':
        break;
    }
  };

  const finish = (after: BattleState) => {
    if (after.outcome === 'won') {
      haptic.success();
      playSfx('victory', 0.7);
      if (tries === 0) run.answer(true);
      setStage(battle.outro.length ? 'outro' : 'done');
      if (!battle.outro.length) run.solve();
    } else if (after.outcome === 'lost') {
      playSfx('lose');
      if (tries === 0) run.answer(false);
      setTries((x) => x + 1);
      run.miss();
      setStage('lost');
    }
  };

  const apply = (r: { state: BattleState; steps: Step[] }) => {
    if (!r.steps.length) return;
    setState(r.state);
    setAiming(null);
    playback.play(
      r.steps,
      showStep,
      (s) => GAP[s.event.type] ?? 300,
      () => {
        setShown(r.state);
        finish(r.state);
      },
    );
  };

  const pick = (skill: SkillId) => {
    if (playback.busy) return;
    if (blockedBy(state, skill)) {
      haptic.error();
      setMessage(blockText(blockedBy(state, skill)!, skill));
      return;
    }
    haptic.tap();
    if (!SKILL_INFO[skill].target) return apply(castSkill(state, skill));
    if (aiming === skill) {
      setAiming(null);
      return;
    }
    if (state.enemies.length === 1) return apply(castSkill(state, skill, state.enemies[0]!.uid));
    setAiming(skill);
    setMessage(`${SKILL_INFO[skill].name}: toque no alvo.`);
  };

  const aim = (uid: string) => {
    if (!aiming || playback.busy) return;
    apply(castSkill(state, aiming, uid));
  };

  const retry = () => {
    const fresh = startBattle(run.level, battle);
    setState(fresh);
    setShown(fresh);
    setAiming(null);
    setMessage(t.start);
    setStage('fight');
  };

  if (stage === 'intro' || stage === 'outro') {
    const lines = stage === 'intro' ? battle.intro : battle.outro;
    return (
      <GameScreen run={run} tip={t.tip} unit="Luta" summary={t.summary}>
        <Cutscene
          key={stage}
          lines={lines}
          ending={stage === 'outro' && finale}
          doneLabel={stage === 'intro' ? 'Lutar!' : 'Continuar'}
          testID={`batalha-${stage}`}
          onDone={() => {
            if (stage === 'intro') setStage('fight');
            else {
              setStage('done');
              run.solve();
            }
          }}
        />
      </GameScreen>
    );
  }

  const k = shown.kivo;
  const footer =
    stage === 'done' ? (
      <SolvedPanel run={run} title={t.right} body={battle.explanation} />
    ) : stage === 'lost' ? (
      <MissPanel tries={tries} title={t.wrong} body={t.wrongBody} hint={battle.hint} onRetry={retry} />
    ) : (
      <Button
        label="Encerrar turno"
        leadingIcon={Hourglass}
        onPress={() => {
          if (playback.busy) return;
          haptic.tap();
          apply(endTurn(state));
        }}
        disabled={playback.busy || state.outcome !== 'playing'}
        testID="batalha-end-turn"
      />
    );

  return (
    <GameScreen run={run} tip={t.tip} unit="Luta" summary={t.summary} footer={footer}>
      <View
        style={[styles.stage, { backgroundColor: n.night }]}
        onLayout={(e: LayoutChangeEvent) => {
          setStageH(e.nativeEvent.layout.height);
          setStageW(e.nativeEvent.layout.width);
        }}
        accessibilityLabel={`Luta: Kivo com ${k.hp} de ${KIVO_HP} de vida contra ${shown.enemies.map((e) => `${enemyName(e)} com ${e.hp} de vida`).join(', ')}`}
        testID="batalha-stage">
        <PlaceBackdrop place={battle.place} />
        <FallingSnow height={stageH} />
        <KivoFighter hp={k.hp} firewall={k.firewall} pulse={pulses.kivo} floats={floats.at('kivo')} />
        <View style={styles.enemies}>
          {shown.enemies.map((e) => (
            <EnemyCard
              key={e.uid}
              enemy={e}
              pulse={pulses[e.uid]}
              floats={floats.at(e.uid)}
              aiming={aiming !== null}
              onPress={() => aim(e.uid)}
              onLayout={(y) => {
                enemyY.current[e.uid] = y;
              }}
            />
          ))}
        </View>
        {shot ? <Shot key={shot.n} color={shot.color} toY={shot.toY} width={stageW} /> : null}
        <StageFlash n={flash} />
      </View>

      <View style={styles.status}>
        <Energy value={k.energy} max={k.maxEnergy} />
        {k.firewall ? <Chip icon={ShieldCheck} text="Firewall" color={n.blue} /> : null}
        {k.guard > 0 ? <Chip icon={KeyRound} text={`2FA (${k.guard})`} color={n.green} /> : null}
        {k.breach > 0 ? <Chip icon={ShieldAlert} text="Brecha" color={n.red} /> : null}
        {k.locked.length ? <Chip icon={Lock} text={`${k.locked.length} trancadas`} color={n.red} /> : null}
      </View>

      <View style={[styles.message, { backgroundColor: c.surface, borderColor: c.border }]} accessibilityLiveRegion="polite">
        <Text variant="small" testID="batalha-message">
          {message}
        </Text>
      </View>

      {stage === 'fight' ? (
        <View style={styles.skills}>
          {shown.skills.map((s) => (
            <SkillCard
              key={s}
              skill={s}
              block={playback.busy ? 'over' : blockedBy(state, s)}
              locked={k.locked.includes(s)}
              active={aiming === s}
              onPress={() => pick(s)}
            />
          ))}
        </View>
      ) : null}
    </GameScreen>
  );
}

function blockText(block: NonNullable<ReturnType<typeof blockedBy>>, skill: SkillId): string {
  const name = SKILL_INFO[skill].name;
  switch (block) {
    case 'locked':
      return `${name} está trancado pelo ransomware. Use o Backup!`;
    case 'energy':
      return `Falta energia para ${name}. Encerre o turno para recarregar.`;
    case 'used':
      return 'O Backup já foi usado nesta luta.';
    default:
      return 'Agora não dá.';
  }
}

/* ---------- Cena ---------- */

function PlaceBackdrop({ place }: { place: Place }) {
  const n = useNatal();
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 200 120" preserveAspectRatio="xMidYMax slice" pointerEvents="none">
      <Rect x={0} y={92} width={200} height={28} fill={place === 'servidores' ? '#0E1630' : n.wood} opacity={0.85} />
      <Rect x={0} y={92} width={200} height={3} fill={n.snow} opacity={0.5} />
      {place === 'oficina' ? (
        <G opacity={0.55}>
          <Rect x={110} y={20} width={84} height={4} fill={n.wood} />
          <Rect x={110} y={48} width={84} height={4} fill={n.wood} />
          <Circle cx={124} cy={14} r={6} fill={n.red} />
          <Rect x={140} y={8} width={12} height={12} fill={n.green} />
          <Rect x={162} y={10} width={14} height={10} rx={2} fill={n.gold} />
          <Circle cx={130} cy={42} r={6} fill={n.gold} />
          <Rect x={148} y={36} width={12} height={12} fill={n.red} />
          <Path d="M6 84 H100" stroke="#3A4A6B" strokeWidth={6} />
          <Circle cx={12} cy={88} r={3} fill="#3A4A6B" />
          <Circle cx={94} cy={88} r={3} fill="#3A4A6B" />
        </G>
      ) : null}
      {place === 'correio' ? (
        <G opacity={0.5}>
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((col) => (
              <G key={`${r}-${col}`}>
                <Rect x={112 + col * 20} y={8 + r * 22} width={18} height={20} fill="none" stroke={n.wood} strokeWidth={2} />
                {(r + col) % 2 === 0 ? <Rect x={115 + col * 20} y={16 + r * 22} width={12} height={8} fill={n.snow} /> : null}
              </G>
            )),
          )}
          <Rect x={10} y={74} width={24} height={18} fill={n.red} />
          <Path d="M10 74 L22 82 L34 74" stroke={n.snow} strokeWidth={1.5} fill="none" />
        </G>
      ) : null}
      {place === 'estabulo' ? (
        <G opacity={0.55}>
          <Path d="M110 92 V30 L150 8 L190 30 V92" fill="none" stroke={n.wood} strokeWidth={4} />
          <Path d="M120 92 V50 H180 V92 M120 50 L180 92 M180 50 L120 92" stroke={n.wood} strokeWidth={2.5} fill="none" />
          <Rect x={8} y={78} width={26} height={14} rx={3} fill={n.gold} />
          <Rect x={30} y={82} width={22} height={10} rx={3} fill={n.goldDeep} />
          <Path d="M10 82 H32 M12 86 H30" stroke={n.goldDeep} strokeWidth={1} />
        </G>
      ) : null}
      {place === 'servidores' ? (
        <G>
          {[0, 1, 2, 3].map((i) => (
            <G key={i}>
              <Rect x={110 + i * 22} y={10} width={18} height={82} rx={2} fill="#1E2A4A" stroke="#33446E" strokeWidth={1} />
              {[0, 1, 2, 3, 4, 5].map((j) => (
                <G key={j}>
                  <Rect x={113 + i * 22} y={16 + j * 12} width={12} height={2} fill="#33446E" />
                  <Circle cx={126 + i * 22} cy={17 + j * 12} r={1.2} fill={(i + j) % 3 === 0 ? '#E0234E' : '#3DE0F5'} />
                </G>
              ))}
            </G>
          ))}
          <Rect x={8} y={12} width={60} height={36} rx={3} fill="#0B1020" stroke="#8C5CF6" strokeWidth={1.5} />
          <Path d="M16 24 H40 M16 30 H56 M16 36 H34" stroke="#8C5CF6" strokeWidth={2} />
          <Rect x={46} y={20} width={14} height={10} rx={2} fill="#E0234E" opacity={0.8} />
        </G>
      ) : null}
    </Svg>
  );
}

function StageFlash({ n }: { n: number }) {
  const o = useSharedValue(0);
  useEffect(() => {
    if (n === 0) return;
    o.value = withSequence(withTiming(0.7, { duration: 90 }), withTiming(0, { duration: 500 }));
  }, [n, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#8C5CF6' }, style]} />;
}

function Shot({ color, toY, width }: { color: string; toY: number; width: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 260, easing: Easing.in(Easing.quad) });
  }, [p]);
  const fromX = width * 0.3;
  const toX = width - 70;
  const fromY = 120;
  const style = useAnimatedStyle(() => ({
    opacity: p.value < 1 ? 1 : 0,
    transform: [
      { translateX: fromX + (toX - fromX) * p.value },
      { translateY: fromY + (toY - fromY) * p.value },
      { scale: 0.7 + p.value * 0.6 },
    ],
  }));
  return <Animated.View pointerEvents="none" style={[styles.shot, { backgroundColor: color, shadowColor: color }, style]} />;
}

/* ---------- Kivo ---------- */

function KivoFighter({
  hp,
  firewall,
  pulse,
  floats,
}: {
  hp: number;
  firewall: boolean;
  pulse?: Pulse;
  floats: { id: number; text: string; color: string }[];
}) {
  const n = useNatal();
  const x = useSharedValue(0);
  const red = useSharedValue(0);
  const shield = useSharedValue(0);
  useEffect(() => {
    if (!pulse) return;
    if (pulse.kind === 'attack') x.value = withSequence(withTiming(22, { duration: 120 }), withTiming(0, { duration: 200 }));
    if (pulse.kind === 'hurt') {
      x.value = withSequence(
        withTiming(-9, { duration: 50 }),
        withTiming(8, { duration: 60 }),
        withTiming(-5, { duration: 60 }),
        withTiming(0, { duration: 60 }),
      );
      red.value = withSequence(withTiming(0.55, { duration: 60 }), withTiming(0, { duration: 380 }));
    }
  }, [pulse, red, x]);
  useEffect(() => {
    shield.value = firewall
      ? withRepeat(withSequence(withTiming(1, { duration: 600 }), withTiming(0.55, { duration: 600 })), -1)
      : withTiming(0, { duration: 200 });
  }, [firewall, shield]);
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const hurt = useAnimatedStyle(() => ({ opacity: red.value }));
  const bubble = useAnimatedStyle(() => ({ opacity: shield.value, transform: [{ scale: 0.9 + shield.value * 0.1 }] }));
  return (
    <View style={styles.kivo}>
      <Bar value={hp} max={KIVO_HP} color={hp <= 8 ? n.red : n.green} label={`${hp}/${KIVO_HP}`} testID="batalha-kivo-hp" />
      <Animated.View style={move}>
        <Mascot
          pose={pulse?.kind === 'attack' ? 'point' : hp <= 8 ? 'think' : 'thumbsUp'}
          size={118}
          hat
          animate={false}
          interactive={false}
          label="Kivo, com gorro de Natal"
        />
        <Animated.View
          pointerEvents="none"
          style={[styles.bubble, { borderColor: '#9FD8FF', backgroundColor: 'rgba(110,160,255,0.18)' }, bubble]}
        />
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.hurt, hurt]} />
      </Animated.View>
      {floats.map((f) => (
        <FloatText key={f.id} text={f.text} color={f.color} />
      ))}
    </View>
  );
}

/* ---------- Inimigos ---------- */

const INTENT_ICONS: Record<Intent['kind'] | 'rede', LucideIcon> = {
  atacar: Swords,
  rede: CloudLightning,
  senha: KeyRound,
  cripto: Lock,
  brecha: ShieldAlert,
  copiar: Bug,
  invocar: Bug,
  abrir: Unlock,
  esperar: Hourglass,
};
const intentKey = (i: Intent) => (i.kind === 'atacar' && i.net ? 'rede' : i.kind);

function EnemyCard({
  enemy,
  pulse,
  floats,
  aiming,
  onPress,
  onLayout,
}: {
  enemy: Enemy;
  pulse?: Pulse;
  floats: { id: number; text: string; color: string }[];
  aiming: boolean;
  onPress: () => void;
  onLayout: (centerY: number) => void;
}) {
  const n = useNatal();
  const x = useSharedValue(0);
  const bob = useSharedValue(0);
  const white = useSharedValue(0);
  const grow = useSharedValue(1);
  const boss = enemy.kind === 'glitch';
  useEffect(() => {
    bob.value = withRepeat(withSequence(withTiming(-4, { duration: 700 }), withTiming(0, { duration: 700 })), -1);
  }, [bob]);
  useEffect(() => {
    if (!pulse) return;
    if (pulse.kind === 'hit') {
      x.value = withSequence(withTiming(8, { duration: 50 }), withTiming(-6, { duration: 60 }), withTiming(0, { duration: 60 }));
      white.value = withSequence(withTiming(0.8, { duration: 50 }), withTiming(0, { duration: 260 }));
    }
    if (pulse.kind === 'act') x.value = withSequence(withTiming(-26, { duration: 140 }), withTiming(0, { duration: 220 }));
    if (pulse.kind === 'reveal') {
      grow.value = withSequence(withTiming(1.25, { duration: 160 }), withTiming(1, { duration: 240 }));
      white.value = withSequence(withTiming(1, { duration: 80 }), withTiming(0, { duration: 400 }));
    }
  }, [grow, pulse, white, x]);
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: bob.value }, { scale: grow.value }] }));
  const flash = useAnimatedStyle(() => ({ opacity: white.value }));
  const intent = intentOf(enemy);
  const Icon = INTENT_ICONS[intentKey(intent)];
  const open = turnsToOpen(enemy);
  const label = open !== null && intent.kind !== 'abrir' ? `Abre em ${open}` : intentText(intent);
  const size = boss ? 96 : 54;
  return (
    <Animated.View
      entering={ZoomIn.duration(260)}
      exiting={ZoomOut.duration(260)}
      onLayout={(e) => onLayout(e.nativeEvent.layout.y + e.nativeEvent.layout.height / 2)}>
      <Pressable
        onPress={onPress}
        disabled={!aiming}
        accessibilityRole={aiming ? 'button' : undefined}
        accessibilityLabel={`${enemyName(enemy)}: ${enemy.hp} de ${enemy.maxHp} de vida${enemy.shield ? `, armadura ${enemy.shield}` : ''}. Próxima ação: ${label}`}
        testID={`batalha-enemy-${enemy.uid}`}
        style={[styles.enemy, aiming ? { borderColor: n.gold, backgroundColor: 'rgba(242,179,61,0.18)' } : null]}>
        <View style={[styles.intent, { backgroundColor: intent.kind === 'atacar' || intent.kind === 'abrir' ? n.red : '#3B4A6E' }]}>
          <Icon size={12} color="#FFFFFF" />
          <Text variant="small" style={styles.intentText} numberOfLines={1}>
            {label}
          </Text>
        </View>
        <View style={styles.enemyRow}>
          <Animated.View style={move}>
            <EnemySprite kind={enemy.kind} hidden={enemy.hidden} size={size} />
            <Animated.View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF', borderRadius: 12 }, flash]}
            />
          </Animated.View>
          <View style={styles.enemyInfo}>
            <Text variant="small" color={n.onNight} numberOfLines={2} style={styles.enemyName}>
              {enemyName(enemy)}
            </Text>
            <Bar value={enemy.hp} max={enemy.maxHp} color={n.red} label={`${enemy.hp}`} shield={enemy.shield} />
          </View>
        </View>
        {floats.map((f) => (
          <FloatText key={f.id} text={f.text} color={f.color} />
        ))}
      </Pressable>
    </Animated.View>
  );
}

/* ---------- Pecinhas ---------- */

function Bar({
  value,
  max,
  color,
  label,
  shield = 0,
  testID,
}: {
  value: number;
  max: number;
  color: string;
  label: string;
  shield?: number;
  testID?: string;
}) {
  const w = useSharedValue(value / max);
  useEffect(() => {
    w.value = withTiming(Math.max(0, value / max), { duration: 320 });
  }, [max, value, w]);
  const fill = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={styles.barWrap} testID={testID}>
      <View style={styles.bar}>
        <Animated.View style={[styles.barFill, { backgroundColor: color }, fill]} />
      </View>
      <Text variant="small" style={styles.barText}>
        {shield ? `${label} +${shield}` : label}
      </Text>
    </View>
  );
}

function Energy({ value, max }: { value: number; max: number }) {
  const n = useNatal();
  return (
    <View style={styles.energy} accessibilityLabel={`Energia: ${value} de ${max}`} testID="batalha-energy">
      {Array.from({ length: max }, (_, i) => (
        <View key={i} style={[styles.pip, { backgroundColor: i < value ? n.gold : 'transparent', borderColor: n.goldDeep }]}>
          <Zap size={12} color={i < value ? '#5A3B00' : n.goldDeep} />
        </View>
      ))}
    </View>
  );
}

function Chip({ icon: Icon, text, color }: { icon: LucideIcon; text: string; color: string }) {
  return (
    <View style={[styles.chip, { borderColor: color }]}>
      <Icon size={13} color={color} />
      <Text variant="small" style={{ color }}>
        {text}
      </Text>
    </View>
  );
}

function SkillCard({
  skill,
  block,
  locked,
  active,
  onPress,
}: {
  skill: SkillId;
  block: ReturnType<typeof blockedBy>;
  locked: boolean;
  active: boolean;
  onPress: () => void;
}) {
  const { c } = useTheme();
  const n = useNatal();
  const info = SKILL_INFO[skill];
  const Icon = locked ? Lock : SKILL_ICONS[skill];
  const off = block !== null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, selected: active }}
      accessibilityLabel={`${info.name}, custa ${info.cost} de energia. ${locked ? 'Trancada pelo ransomware.' : info.about}`}
      testID={`batalha-skill-${skill}`}
      style={({ pressed }) => [
        styles.skill,
        {
          borderColor: active ? n.gold : locked ? n.red : c.border,
          backgroundColor: active ? c.warningSoft : pressed ? c.surfacePressed : c.surface,
          opacity: off && !active ? 0.5 : 1,
        },
      ]}>
      <View style={styles.skillHead}>
        <Icon size={16} color={locked ? n.red : c.text} />
        <Text variant="bodyStrong" numberOfLines={2} style={styles.flex}>
          {info.name}
        </Text>
        <View style={[styles.cost, { backgroundColor: n.gold }]}>
          <Text variant="small" style={styles.costText}>
            {info.cost}
          </Text>
        </View>
      </View>
      <Text variant="small" color="textMuted" numberOfLines={3}>
        {locked ? 'Trancada! Use o Backup.' : info.about}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stage: { height: 280, borderRadius: radius.lg, overflow: 'hidden' },
  kivo: { position: 'absolute', left: 8, bottom: 10, width: 120, alignItems: 'center', gap: 4 },
  bubble: { position: 'absolute', left: -6, right: -6, top: -6, bottom: -6, borderRadius: 80, borderWidth: 3 },
  hurt: { backgroundColor: '#FF3B4E', borderRadius: 60 },
  enemies: { position: 'absolute', right: 8, top: 0, bottom: 0, justifyContent: 'center', gap: 4, width: 168 },
  enemy: { borderRadius: radius.md, borderWidth: 2, borderColor: 'transparent', padding: 4, gap: 2 },
  enemyRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  enemyInfo: { flex: 1, gap: 2 },
  enemyName: { fontWeight: '700' },
  intent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    borderRadius: radius.full,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  intentText: { color: '#FFFFFF', fontSize: 11 },
  shot: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    shadowOpacity: 0.9,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  barWrap: { width: '100%', gap: 1 },
  bar: { height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  barText: { color: '#F4F7FC', fontSize: 11 },
  status: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  energy: { flexDirection: 'row', gap: 4 },
  pip: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  message: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    minHeight: 40,
    justifyContent: 'center',
  },
  skills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  skill: { width: '48.5%', flexGrow: 1, borderWidth: 2, borderRadius: radius.md, padding: space.sm, gap: 2 },
  skillHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cost: { minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  costText: { color: '#5A3B00', fontWeight: '700' },
});
