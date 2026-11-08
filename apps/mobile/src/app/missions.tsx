import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, ChevronDown, ChevronUp } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/art/Badge';
import { MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Choice';
import { ListGroup } from '@/components/ui/List';
import { ProgressBar, ProgressRing } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { achievementProgress, achievements } from '@/domain/achievements';
import { type Mission, missionProgress, missions, periodLabel } from '@/domain/missions';
import { useAchievementContext } from '@/hooks/useTrack';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Tab = 'missions' | 'achievements';

/** Missão como linha de lista (sem um card por item): anel, objetivo, metadados e detalhes sob demanda. */
function MissionRow({ mission }: { mission: Mission }) {
  const router = useRouter();
  const { c } = useTheme();
  const activities = useProgress((s) => s.activities);
  const [open, setOpen] = useState(false);
  const p = missionProgress(mission, activities);

  return (
    <View testID={`mission-${mission.id}`}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${mission.title}. ${p.current} de ${p.target}. ${p.done ? 'Concluída.' : ''} Recompensa ${mission.rewardXp} XP.`}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => [styles.missionHead, pressed && { backgroundColor: c.surfaceMuted }]}>
        <ProgressRing value={p.ratio} size={46} stroke={4} color={p.done ? c.successFill : c.accent} label={`${p.current} de ${p.target}`}>
          {p.done ? (
            <Check size={18} color={c.success} strokeWidth={3} />
          ) : (
            <Text variant="small">
              {p.current}/{p.target}
            </Text>
          )}
        </ProgressRing>
        <View style={styles.flex}>
          <Text variant="subheading" color={p.done ? 'textMuted' : 'text'}>
            {mission.title}
          </Text>
          <Text variant="caption" color="textMuted">
            {mission.minutes} min · {mission.difficulty} ·{' '}
            <Text variant="caption" color={p.done ? 'success' : 'accent'}>
              {p.done ? 'Concluída' : `+${mission.rewardXp} XP`}
            </Text>
          </Text>
        </View>
        {open ? <ChevronUp size={20} color={c.textSubtle} /> : <ChevronDown size={20} color={c.textSubtle} />}
      </Pressable>
      {open ? (
        <View style={styles.details}>
          <Text variant="callout">{mission.description}</Text>
          <Text variant="caption" color="textMuted">
            Como concluir: {mission.criterion}
          </Text>
          {!p.done ? (
            <Button label="Ir para a atividade" variant="outline" compact block={false} onPress={() => router.push(mission.href)} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export default function MissionsScreen() {
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
  const { c } = useTheme();
  const [tab, setTab] = useState<Tab>(tabParam === 'achievements' ? 'achievements' : 'missions');
  const ctx = useAchievementContext();
  const unlocked = useProgress((s) => s.achievements);

  return (
    <Screen topBar={<TopBar title={tab === 'missions' ? 'Missões' : 'Conquistas'} />} gap={space.xl}>
      <Segmented<Tab>
        label="Missões ou conquistas"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'missions', label: 'Missões' },
          { value: 'achievements', label: 'Conquistas' },
        ]}
      />

      {tab === 'missions' ? (
        <>
          <MascotTip face="wink" text="Missões são atalhos para praticar o que importa. Nada de repetir só para passar tempo na tela." />
          {(['daily', 'weekly', 'track'] as const).map((period) => (
            <Section key={period} eyebrow={periodLabel[period]}>
              <ListGroup>
                {missions
                  .filter((m) => m.period === period)
                  .map((m) => (
                    <MissionRow key={m.id} mission={m} />
                  ))}
              </ListGroup>
            </Section>
          ))}
        </>
      ) : (
        <>
          <Text variant="callout" color="textMuted">
            {Object.keys(unlocked).length} de {achievements.length} conquistas. Cada uma representa algo que você demonstrou saber ou fazer.
          </Text>
          <View style={styles.grid}>
            {achievements.map((a) => {
              const p = achievementProgress(a, ctx);
              const at = unlocked[a.id];
              return (
                <View
                  key={a.id}
                  testID={`achievement-${a.id}`}
                  accessible
                  accessibilityLabel={`${a.title}. ${at ? 'Desbloqueada' : `Bloqueada, ${p.current} de ${p.target}`}. ${a.criterion}`}
                  style={[styles.achievement, { backgroundColor: c.surface, borderColor: c.border }]}>
                  <Badge shape={a.shape} glyph={a.glyph} category={a.category} size={60} locked={!at} />
                  <Text variant="bodyStrong" align="center">
                    {a.title}
                  </Text>
                  <Text variant="small" color="textMuted" align="center">
                    {at ? `Desbloqueada em ${new Date(at).toLocaleDateString('pt-BR')}` : a.criterion}
                  </Text>
                  {!at ? (
                    <View style={styles.achievementBar}>
                      <ProgressBar value={p.ratio} height={5} color={c.accent} label={`${p.current} de ${p.target}`} />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  missionHead: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  details: { gap: space.sm, paddingHorizontal: space.lg, paddingBottom: space.lg, paddingLeft: space.lg + 46 + space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  achievement: { flexBasis: '47%', flexGrow: 1, borderWidth: 1, borderRadius: radius.lg, padding: space.lg, alignItems: 'center', gap: space.sm },
  achievementBar: { alignSelf: 'stretch', marginTop: space.xs },
});
