import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, BookOpen, Check, Clock, Flag, Gamepad2, Hammer, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { MascotHead, MascotSay, MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Tag } from '@/components/ui/Section';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import type { ModuleKind } from '@/content/professions';
import {
  hrefForNode,
  type NodeStatus,
  nodeStatuses,
  type RoadmapNode,
  type RoadmapStage,
  roadmapFor,
  roadmapProgress,
} from '@/content/roadmaps';
import { useTrack } from '@/hooks/useTrack';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const ROW = 96;
const NODE = 60;
const kindIcon: Record<ModuleKind, LucideIcon> = { lesson: BookOpen, game: Gamepad2, project: Hammer, assessment: Flag };
const kindLabel: Record<ModuleKind, string> = { lesson: 'Microaula', game: 'Mini-jogo', project: 'Projeto', assessment: 'Avaliação' };
const statusLabel: Record<NodeStatus, string> = {
  done: 'Concluída',
  current: 'Você está aqui',
  available: 'Disponível',
  soon: 'Em produção',
};

/** Posição horizontal do nó: caminho sinuoso junto à margem esquerda. */
const xFor = (i: number) => 64 + Math.round(32 * Math.sin(i * 1.1));

function Pulse({ color }: { color: string }) {
  const { reduceMotion } = useTheme();
  const t = useSharedValue(0);
  useEffect(() => {
    if (!reduceMotion) t.value = withRepeat(withTiming(1, { duration: 1400 }), -1, false);
  }, [reduceMotion, t]);
  const style = useAnimatedStyle(() => ({ opacity: 0.45 * (1 - t.value), transform: [{ scale: 1 + t.value * 0.45 }] }));
  if (reduceMotion) return null;
  return <Animated.View pointerEvents="none" style={[styles.pulse, { borderColor: color }, style]} />;
}

function StageMap({
  stage,
  statuses,
  onOpen,
}: {
  stage: RoadmapStage;
  statuses: Record<string, NodeStatus>;
  onOpen: (n: RoadmapNode) => void;
}) {
  const { c } = useTheme();
  const h = stage.nodes.length * ROW;
  const centers = stage.nodes.map((_, i) => ({ x: xFor(i), y: ROW / 2 + i * ROW }));

  return (
    <View style={{ height: h }}>
      <Svg width={140} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
        {centers.slice(1).map((p, k) => {
          const a = centers[k];
          const done = statuses[stage.nodes[k].id] === 'done' && statuses[stage.nodes[k + 1].id] === 'done';
          return (
            <Path
              key={k}
              d={`M${a.x} ${a.y} C${a.x} ${a.y + ROW / 2} ${p.x} ${p.y - ROW / 2} ${p.x} ${p.y}`}
              stroke={done ? c.successFill : c.borderStrong}
              strokeWidth={done ? 5 : 4}
              strokeDasharray={done ? undefined : '2 9'}
              strokeLinecap="round"
              fill="none"
            />
          );
        })}
      </Svg>
      {stage.nodes.map((n, i) => {
        const s = statuses[n.id];
        const Icon = s === 'done' ? Check : kindIcon[n.kind];
        const bg =
          s === 'done' ? c.successFill : s === 'current' ? c.accent : s === 'available' ? c.surface : c.surfaceMuted;
        const fg = s === 'done' ? '#FFFFFF' : s === 'current' ? c.onAccent : s === 'available' ? c.text : c.textSubtle;
        return (
          <Pressable
            key={n.id}
            testID={`node-${n.id}`}
            accessibilityRole="button"
            accessibilityLabel={`${n.title}. ${kindLabel[n.kind]}, ${n.minutes} minutos. ${statusLabel[s]}.`}
            onPress={() => onOpen(n)}
            style={({ pressed }) => [styles.row, { top: i * ROW }, pressed && { backgroundColor: c.surfaceMuted }]}>
            <View style={[styles.nodeWrap, { left: centers[i].x - NODE / 2 }]}>
              {s === 'current' ? <Pulse color={c.accent} /> : null}
              <View
                style={[
                  styles.node,
                  {
                    backgroundColor: bg,
                    borderColor: s === 'available' ? c.text : s === 'soon' ? c.borderStrong : bg,
                    borderStyle: s === 'soon' ? 'dashed' : 'solid',
                  },
                ]}>
                <Icon size={24} color={fg} strokeWidth={s === 'done' ? 3 : 2.3} />
              </View>
              {/* O mascote "senta" na etapa atual: você está aqui. */}
              {s === 'current' ? <MascotHead size={34} face="wink" style={styles.nodeMascot} /> : null}
            </View>
            <View style={styles.label}>
              {s === 'current' ? <Tag label="Você está aqui" bg={c.accentSoft} fg={c.text} /> : null}
              <Text variant="subheading" color={s === 'soon' ? 'textMuted' : 'text'} numberOfLines={2}>
                {n.title}
              </Text>
              <Text variant="small" color="textMuted">
                {kindLabel[n.kind]} · {n.minutes} min{s === 'soon' ? ' · em produção' : s === 'done' ? ' · concluída' : ''}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function RoadmapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const roadmap = roadmapFor(id);
  const completed = useProgress((s) => s.completedNodes);
  const gameLevels = useProgress((s) => s.gameLevels);
  const track = useTrack();
  const [open, setOpen] = useState<RoadmapNode | null>(null);

  if (!roadmap) {
    return (
      <Screen topBar={<TopBar title="Roadmap" />}>
        <MascotSay pose="think" text="Não encontrei este roadmap. Que tal escolher uma profissão em Explorar?" />
        <Button label="Explorar profissões" onPress={() => router.replace('/explore')} />
      </Screen>
    );
  }

  const statuses = nodeStatuses(roadmap, completed, roadmap.id === 'fundamentos' ? track.startAt : undefined);
  const progress = roadmapProgress(roadmap, completed);
  const openStatus = open ? statuses[open.id] : null;
  const openHref = open ? hrefForNode(open, gameLevels[open.target?.id ?? ''] ?? {}) : null;

  return (
    <Screen topBar={<TopBar title="Roadmap" fallbackHref="/learn" />} gap={space['2xl']}>
      <View style={styles.head}>
        <Text variant="eyebrow" color="textMuted">
          Mapa de aprendizagem
        </Text>
        <Text variant="display" accessibilityRole="header">
          {roadmap.title}
        </Text>
        <Text variant="callout" color="textMuted">
          {roadmap.summary}
        </Text>
        <View style={styles.progressRow}>
          <View style={styles.flex}>
            <ProgressBar value={progress.ratio} label="Progresso do roadmap" />
          </View>
          <Text variant="caption" color="textMuted">
            {progress.done}/{progress.total} etapas
          </Text>
        </View>
        <View style={styles.legend} accessible accessibilityLabel="Legenda: verde concluída, laranja você está aqui, contorno disponível, tracejado em produção">
          {[
            { label: 'Concluída', style: { backgroundColor: c.successFill } },
            { label: 'Você está aqui', style: { backgroundColor: c.accent } },
            { label: 'Disponível', style: { borderWidth: 2, borderColor: c.text } },
            { label: 'Em produção', style: { borderWidth: 2, borderColor: c.borderStrong, borderStyle: 'dashed' as const } },
          ].map((l) => (
            <View key={l.label} style={styles.legendItem}>
              <View style={[styles.legendDot, l.style]} />
              <Text variant="small" color="textMuted">
                {l.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <MascotTip
        face="happy"
        text={`Eu fico na etapa em que você está. Toque em qualquer etapa para ver o que tem nela — a ordem é só uma sugestão.`}
        testID="roadmap-mascot"
      />

      {roadmap.stages.map((stage, si) => {
        const done = stage.nodes.filter((n) => statuses[n.id] === 'done').length;
        return (
          <View key={stage.id} style={styles.stage}>
            <View style={[styles.stageHead, { borderColor: c.border }]}>
              <Text variant="eyebrow" color="textMuted">
                Etapa {si + 1} · {stage.level}
              </Text>
              <Text variant="heading">{stage.title}</Text>
              <Text variant="caption" color="textMuted">
                {stage.description} · {done}/{stage.nodes.length}
              </Text>
            </View>
            <StageMap stage={stage} statuses={statuses} onOpen={setOpen} />
          </View>
        );
      })}

      <View style={[styles.note, { backgroundColor: c.surfaceMuted }]}>
        <Text variant="callout" color="textMuted">
          Todas as etapas ficam abertas: você pode seguir a ordem recomendada ou escolher por onde ir. Nenhum conhecimento é bloqueado por
          plano.
        </Text>
      </View>

      <Sheet
        visible={!!open}
        onClose={() => setOpen(null)}
        label={open?.title ?? 'Etapa'}
        footer={
          open ? (
            openHref && openStatus !== 'soon' ? (
              <Button
                label={openStatus === 'done' ? 'Fazer de novo' : 'Começar'}
                variant={openStatus === 'done' ? 'outline' : 'primary'}
                icon={ArrowRight}
                onPress={() => {
                  setOpen(null);
                  router.push(openHref);
                }}
                testID="node-start"
              />
            ) : (
              <Button label="Entendi" variant="outline" onPress={() => setOpen(null)} />
            )
          ) : null
        }>
        {open && openStatus ? (
          <>
            <View style={styles.sheetTags}>
              <Tag label={kindLabel[open.kind]} bg={c.surfaceMuted} fg={c.text} />
              <Tag
                label={statusLabel[openStatus]}
                bg={openStatus === 'done' ? c.successSoft : openStatus === 'current' ? c.accentSoft : c.surfaceMuted}
                fg={openStatus === 'done' ? c.success : c.text}
              />
            </View>
            <Text variant="title">{open.title}</Text>
            <Text variant="body" color="textMuted">
              {open.objective}
            </Text>
            <View style={styles.meta}>
              <Clock size={16} color={c.textMuted} />
              <Text variant="caption" color="textMuted">
                {open.minutes} min
              </Text>
            </View>
            <View style={styles.activities}>
              {open.activities.map((a) => (
                <View key={a} style={styles.activity}>
                  <View style={[styles.activityDot, { backgroundColor: c.accent }]} />
                  <Text variant="callout">{a}</Text>
                </View>
              ))}
            </View>
            {openStatus === 'soon' ? (
              <View style={[styles.note, { backgroundColor: c.warningSoft }]}>
                <Text variant="callout">
                  Esta etapa está em produção pela equipe pedagógica e passa por revisão técnica antes de publicar. Ela não está bloqueada
                  por plano — só ainda não chegou.
                </Text>
              </View>
            ) : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { gap: space.sm, paddingTop: space.sm },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.xs },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  stage: { gap: space.lg },
  stageHead: { gap: 2, borderTopWidth: 1, paddingTop: space.lg },
  row: { position: 'absolute', left: 0, right: 0, height: ROW, flexDirection: 'row', alignItems: 'center', borderRadius: radius.md },
  nodeWrap: { position: 'absolute', width: NODE, height: NODE, alignItems: 'center', justifyContent: 'center' },
  node: { width: NODE, height: NODE, borderRadius: NODE / 2, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  nodeMascot: { position: 'absolute', top: -18, left: -26 },
  pulse: { position: 'absolute', width: NODE, height: NODE, borderRadius: NODE / 2, borderWidth: 3 },
  label: { marginLeft: 136, flex: 1, gap: 3, paddingRight: space.sm },
  note: { borderRadius: radius.md, padding: space.lg },
  sheetTags: { flexDirection: 'row', gap: space.sm },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  activities: { gap: space.sm },
  activity: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  activityDot: { width: 6, height: 6, borderRadius: 3 },
});
