import { useRouter } from 'expo-router';
import { ArrowRight, ChevronRight, Flame, Target } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/art/Badge';
import { MascotHead } from '@/components/mascot/Mascot';
import { HolidayGarland } from '@/components/natal/HolidayGarland';
import { SnowLayer } from '@/components/natal/kit';
import { GameTile } from '@/components/learning/GameTile';
import { QuickChallengeCard } from '@/components/learning/QuickChallenge';
import { Button } from '@/components/ui/Button';
import { Columns } from '@/components/ui/Columns';
import { ProgressBar, ProgressRing } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { games } from '@/content/games';
import { hrefForNode } from '@/content/roadmaps';
import { missionOfTheDay, missionProgress } from '@/domain/missions';
import { weeklyPlan } from '@/domain/mentor';
import { greeting } from '@/domain/profile';
import { useLayout } from '@/hooks/useLayout';
import { useNextAchievement, useStats, useTrack } from '@/hooks/useTrack';
import { isHolidaySeason } from '@/lib/season';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { gutter, radius, space } from '@/theme/tokens';

const playable = games.filter((g) => g.status === 'available');
/**
 * Jogos do carrossel do Início. Na temporada de Natal, os especiais aparecem
 * primeiro; fora dela, somem (ver src/lib/season.ts).
 */
function carouselGames(holiday: boolean): typeof playable {
  if (!holiday) return playable.filter((g) => !g.season);
  return [
    ...playable.filter((g) => g.adventure),
    ...playable.filter((g) => g.season && !g.adventure),
    ...playable.filter((g) => !g.season),
  ];
}

const kindLabel = { lesson: 'Microaula', game: 'Mini-jogo', project: 'Projeto', assessment: 'Avaliação' } as const;

export default function HomeScreen() {
  const router = useRouter();
  const { c } = useTheme();
  const holiday = isHolidaySeason();
  const available = carouselGames(holiday);
  const { compact, desktop } = useLayout();
  const nickname = useProfile((s) => s.nickname);
  const stats = useStats();
  const track = useTrack();
  const gameLevels = useProgress((s) => s.gameLevels);
  const activities = useProgress((s) => s.activities);
  const conceptStats = useProgress((s) => s.concepts);
  const streak = useProgress((s) => s.streak);
  const dailyMinutes = useProfile((s) => s.dailyMinutes);
  const plan = weeklyPlan({
    now: new Date(),
    dailyMinutes,
    activities,
    concepts: conceptStats,
    streak,
    next: track.next ? { title: track.next.title, kind: track.next.kind } : null,
  });
  const mission = missionOfTheDay(activities);
  const mp = missionProgress(mission, activities);
  const next = useNextAchievement();
  const fresh = track.progress.done === 0;
  const nextHref = track.next ? hrefForNode(track.next, gameLevels[track.next.target?.id ?? ''] ?? {}) : null;

  return (
    <Screen testID="home" gap={space['3xl']} width="wide">
      {holiday ? <HolidayGarland charm="bells" /> : null}
      {/* Cabeçalho: saudação + sequência + nível */}
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text variant="eyebrow" color="textMuted">
            {fresh ? 'Primeiro dia' : `Nível ${stats.level.level} · ${stats.xp} XP`}
          </Text>
          <Text variant="title" accessibilityRole="header" numberOfLines={2}>
            {greeting(new Date(), nickname)}
          </Text>
        </View>
        <View
          accessible
          accessibilityLabel={`Sequência de ${stats.streak} ${stats.streak === 1 ? 'dia' : 'dias'}`}
          style={[styles.streak, { backgroundColor: stats.streak > 0 ? c.accentSoft : c.surfaceMuted }]}>
          <Flame size={18} color={stats.streak > 0 ? c.accent : c.textSubtle} fill={stats.streak > 0 ? c.accent : 'transparent'} />
          <Text variant="bodyStrong">{stats.streak}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Perfil. Nível ${stats.level.level}`} onPress={() => router.push('/profile')}>
          <ProgressRing value={stats.level.progress} size={46} stroke={4} label={`Progresso do nível ${stats.level.level}`}>
            <Text variant="bodyStrong">{stats.level.level}</Text>
          </ProgressRing>
        </Pressable>
      </View>

      <Columns
        main={
          <>
            {/* Continuar a trilha */}
            <View style={[styles.hero, { backgroundColor: c.hero }]} testID="home-continue">
              {holiday ? <SnowLayer color="#FFFFFF" opacity={0.22} /> : null}
              <View style={styles.heroTop}>
                <Text variant="eyebrow" color={c.onHeroMuted}>
                  {fresh ? 'Comece por aqui' : 'Continue de onde parou'}
                </Text>
                <MascotHead size={40} face={fresh ? 'wink' : 'happy'} hat={holiday} />
              </View>
              {track.next ? (
                <>
                  <Text variant="title" color={c.onHero} style={compact ? styles.heroTitleCompact : null}>
                    {track.next.title}
                  </Text>
                  <Text variant="callout" color={c.onHeroMuted}>
                    {track.stage.title} · {kindLabel[track.next.kind]}
                  </Text>
                </>
              ) : (
                <Text variant="title" color={c.onHero}>
                  Você concluiu tudo o que está disponível nesta trilha.
                </Text>
              )}
              {/* Caminho da etapa: o ponto laranja marca "você está aqui" */}
              <View style={styles.path} accessibilityLabel={`${track.progress.done} de ${track.progress.total} etapas concluídas`} accessible>
                {track.stage.nodes.map((n, i) => {
                  const s = track.statuses[n.id];
                  return (
                    <View key={n.id} style={[styles.pathItem, i === 0 && styles.pathFirst]}>
                      {i > 0 ? <View style={[styles.pathLine, { backgroundColor: s === 'done' ? c.successFill : 'rgba(255,255,255,0.18)' }]} /> : null}
                      <View
                        style={[
                          styles.pathDot,
                          s === 'done' && { backgroundColor: c.successFill, borderColor: c.successFill },
                          s === 'current' && { backgroundColor: c.accent, borderColor: c.accent, width: 16, height: 16, borderRadius: 8 },
                          (s === 'available' || s === 'soon') && { borderColor: 'rgba(255,255,255,0.35)' },
                        ]}
                      />
                    </View>
                  );
                })}
              </View>
              {nextHref ? (
                <Button label={`${fresh ? 'Começar' : 'Continuar'} · ${track.next?.minutes} min`} icon={ArrowRight} onPress={() => router.push(nextHref)} testID="home-continue-cta" />
              ) : (
                <Button label="Ver o mapa da trilha" icon={ArrowRight} onPress={() => router.push({ pathname: '/roadmap/[id]', params: { id: track.roadmap.id } })} />
              )}
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`${track.roadmap.title}: ${track.progress.done} de ${track.progress.total} etapas. Ver mapa`}
                onPress={() => router.push({ pathname: '/roadmap/[id]', params: { id: track.roadmap.id } })}
                hitSlop={8}
                style={({ pressed }) => [styles.heroFoot, { borderTopColor: 'rgba(255,255,255,0.12)' }, pressed && { opacity: 0.7 }]}>
                <Text variant="caption" color={c.onHeroMuted} numberOfLines={1} style={styles.flex}>
                  {track.roadmap.title} · {track.progress.done}/{track.progress.total}
                </Text>
                <Text variant="caption" color={c.onHero}>
                  Ver mapa
                </Text>
                <ChevronRight size={16} color={c.onHero} />
              </Pressable>
            </View>

            <Section title="Plano da semana" action={{ label: 'Abrir o Mentor', onPress: () => router.push('/mentor') }}>
              <Pressable
                testID="home-mentor"
                accessibilityRole="button"
                accessibilityLabel={`Mentor Kivo. ${plan.headline}. ${plan.studiedDays} de ${plan.goalDays} dias de estudo nesta semana.`}
                onPress={() => router.push('/mentor')}
                style={({ pressed }) => [styles.mission, { backgroundColor: pressed ? c.surfaceMuted : c.surface, borderColor: c.border }]}>
                <ProgressRing
                  value={plan.goalDays > 0 ? plan.studiedDays / plan.goalDays : 0}
                  size={52}
                  stroke={5}
                  color={plan.onTrack ? c.successFill : c.accent}
                  label="Progresso da semana">
                  <MascotHead size={34} face={plan.face} hat={holiday} />
                </ProgressRing>
                <View style={styles.flex}>
                  <Text variant="subheading">{plan.headline}</Text>
                  <Text variant="caption" color="textMuted">
                    {plan.studiedDays}/{plan.goalDays} dias · {plan.xpThisWeek} XP · toque para ver seu plano
                  </Text>
                </View>
              </Pressable>
            </Section>

            <Section title="Missão do dia" action={{ label: 'Todas as missões', onPress: () => router.push('/missions') }}>
              <Pressable
                testID="home-mission"
                accessibilityRole="button"
                accessibilityLabel={`${mission.title}. ${mp.current} de ${mp.target}. Recompensa ${mission.rewardXp} XP.`}
                onPress={() => router.push(mission.href)}
                style={({ pressed }) => [styles.mission, { backgroundColor: pressed ? c.surfaceMuted : c.surface, borderColor: c.border }]}>
                <ProgressRing value={mp.ratio} size={52} stroke={5} color={mp.done ? c.successFill : c.accent} label="Progresso da missão">
                  {mp.done ? <Text variant="small" color="success">OK</Text> : <Target size={20} color={c.text} />}
                </ProgressRing>
                <View style={styles.flex}>
                  <Text variant="subheading">{mission.title}</Text>
                  <Text variant="caption" color="textMuted">
                    {mp.done ? 'Concluída hoje. Bom trabalho!' : `${mp.current}/${mp.target} · ${mission.minutes} min · ${mission.difficulty} · `}
                    {mp.done ? null : (
                      <Text variant="caption" color="accent">
                        +{mission.rewardXp} XP
                      </Text>
                    )}
                  </Text>
                </View>
              </Pressable>
            </Section>

            <Section title="Desafio rápido" action={{ label: 'Duelo 1x1', onPress: () => router.push('/duel') }}>
              <QuickChallengeCard />
            </Section>
          </>
        }
        side={
          <>
            <Section title="Mini-jogos" action={{ label: 'Ver todos', onPress: () => router.push('/games') }}>
              {desktop ? (
                // Coluna lateral: lista vertical, sem rolagem horizontal escondida.
                <View style={styles.gameList}>
                  {available.map((g) => (
                    <GameTile key={g.id} game={g} layout="row" />
                  ))}
                </View>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.games}>
                  {available.map((g) => (
                    <GameTile key={g.id} game={g} width={232} />
                  ))}
                </ScrollView>
              )}
            </Section>

            {next ? (
              <Section title="Próxima conquista">
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/missions', params: { tab: 'achievements' } })}
                  style={({ pressed }) => [styles.achievement, { borderColor: c.border, backgroundColor: pressed ? c.surfaceMuted : 'transparent' }]}>
                  <Badge shape={next.achievement.shape} glyph={next.achievement.glyph} category={next.achievement.category} size={56} locked />
                  <View style={styles.flex}>
                    <Text variant="subheading">{next.achievement.title}</Text>
                    <Text variant="caption" color="textMuted">
                      {next.achievement.criterion}
                    </Text>
                    <View style={styles.achievementBar}>
                      <View style={styles.flex}>
                        <ProgressBar value={next.progress.ratio} height={6} color={c.accent} label={`Progresso: ${next.progress.current} de ${next.progress.target}`} />
                      </View>
                      <Text variant="small" color="textMuted">
                        {next.progress.current}/{next.progress.target}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              </Section>
            ) : null}
          </>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: -space.sm },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.md, height: 40, borderRadius: radius.full },
  hero: { borderRadius: radius.xl, padding: space.xl, gap: space.md, borderCurve: 'continuous', overflow: 'hidden' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 20 },
  path: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.sm },
  pathItem: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  pathFirst: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  heroFoot: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingTop: space.md, marginTop: space.xs, borderTopWidth: StyleSheet.hairlineWidth },
  heroTitleCompact: { fontSize: 22, lineHeight: 28 },
  pathLine: { height: 3, flex: 1, borderRadius: 2, marginHorizontal: 4 },
  pathDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2.5, borderColor: 'transparent' },
  mission: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg, borderWidth: 1 },
  bleed: { marginHorizontal: -gutter },
  games: { paddingHorizontal: gutter, gap: space.md },
  gameList: { gap: space.md },
  achievement: { flexDirection: 'row', gap: space.lg, alignItems: 'center', padding: space.lg, borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed' },
  achievementBar: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.sm },
});
