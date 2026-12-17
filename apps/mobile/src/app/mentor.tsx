import { type Href, useRouter } from 'expo-router';
import { ArrowRight, BookOpen, Dumbbell, Layers, RotateCcw, Sparkles, Target } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { IconTile, ListGroup, ListRow } from '@/components/ui/List';
import { ProgressRing } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { concepts } from '@/content/concepts';
import { hrefForNode } from '@/content/roadmaps';
import { weeklyPlan } from '@/domain/mentor';
import { useTrack } from '@/hooks/useTrack';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Mentor Kivo (plano da semana): o mascote lê o progresso e propõe metas e próximos
 * passos. Tudo local e explicável — nenhum dado sai do aparelho.
 */
export default function MentorScreen() {
  const router = useRouter();
  const { c } = useTheme();
  const activities = useProgress((s) => s.activities);
  const conceptStats = useProgress((s) => s.concepts);
  const streak = useProgress((s) => s.streak);
  const gameLevels = useProgress((s) => s.gameLevels);
  const dailyMinutes = useProfile((s) => s.dailyMinutes);
  const track = useTrack();

  const plan = weeklyPlan({
    now: new Date(),
    dailyMinutes,
    activities,
    concepts: conceptStats,
    streak,
    next: track.next ? { title: track.next.title, kind: track.next.kind } : null,
  });

  const nextHref: Href | null = track.next
    ? hrefForNode(track.next, gameLevels[track.next.target?.id ?? ''] ?? {})
    : null;

  const reviewNames = plan.reviewConceptIds
    .map((id) => concepts[id]?.name)
    .filter((n): n is string => !!n);

  const goalRatio = plan.goalDays > 0 ? plan.studiedDays / plan.goalDays : 0;

  return (
    <Screen topBar={<TopBar title="Mentor Kivo" />} gap={space['2xl']}>
      <MascotTip text={plan.message} face={plan.face} size={56} testID="mentor-message" />

      <Section title="Sua semana">
        <View style={[styles.week, { backgroundColor: c.surface, borderColor: c.border }]}>
          <ProgressRing
            value={goalRatio}
            size={72}
            stroke={7}
            color={plan.onTrack ? c.successFill : c.accent}
            label={`${plan.studiedDays} de ${plan.goalDays} dias de estudo nesta semana`}>
            <Text variant="bodyStrong">
              {plan.studiedDays}/{plan.goalDays}
            </Text>
          </ProgressRing>
          <View style={styles.flex}>
            <Text variant="subheading">{plan.headline}</Text>
            <Text variant="caption" color="textMuted">
              Meta de {plan.goalDays} dias nesta semana · sequência de {plan.streak}{' '}
              {plan.streak === 1 ? 'dia' : 'dias'} · {plan.xpThisWeek} XP em 7 dias
            </Text>
          </View>
        </View>
      </Section>

      <Section title="Seus próximos passos">
        <ListGroup>
          {track.next && nextHref ? (
            <ListRow
              testID="mentor-continue"
              title={`Continuar: ${track.next.title}`}
              subtitle={`${track.stage.title} · ${track.next.minutes} min`}
              leading={
                <IconTile bg={c.primarySoft}>
                  <Target size={18} color={c.primary} />
                </IconTile>
              }
              onPress={() => router.push(nextHref)}
            />
          ) : (
            <ListRow
              testID="mentor-roadmap"
              title="Ver o mapa da trilha"
              subtitle="Você concluiu o que está disponível — escolha o próximo rumo"
              leading={
                <IconTile bg={c.primarySoft}>
                  <ArrowRight size={18} color={c.primary} />
                </IconTile>
              }
              onPress={() => router.push({ pathname: '/roadmap/[id]', params: { id: track.roadmap.id } })}
            />
          )}

          {reviewNames.length > 0 ? (
            <ListRow
              testID="mentor-review"
              title="Revisar com flashcards"
              subtitle={`${reviewNames.length} ${reviewNames.length === 1 ? 'conceito pede' : 'conceitos pedem'} atenção: ${reviewNames.slice(0, 2).join(', ')}${reviewNames.length > 2 ? '…' : ''}`}
              leading={
                <IconTile bg={c.warningSoft}>
                  <RotateCcw size={18} color={c.warning} />
                </IconTile>
              }
              onPress={() => router.push('/flashcards')}
            />
          ) : (
            <ListRow
              testID="mentor-flashcards"
              title="Treinar com flashcards"
              subtitle="Fixe os conceitos com revisão rápida, do seu jeito"
              leading={
                <IconTile bg={c.warningSoft}>
                  <Layers size={18} color={c.warning} />
                </IconTile>
              }
              onPress={() => router.push('/flashcards')}
            />
          )}

          <ListRow
            testID="mentor-game"
            title="Aquecer com um mini-jogo"
            subtitle="5 minutos de prática que valem XP e quebram a rotina"
            leading={
              <IconTile bg={c.accentSoft}>
                <Dumbbell size={18} color={c.accent} />
              </IconTile>
            }
            onPress={() => router.push('/games')}
          />

          <ListRow
            testID="mentor-dictionary"
            title="Aprender uma palavra nova"
            subtitle="Um termo do dicionário para ampliar seu vocabulário tech"
            leading={
              <IconTile bg={c.surfaceMuted}>
                <BookOpen size={18} color={c.text} />
              </IconTile>
            }
            onPress={() => router.push('/dictionary')}
          />
        </ListGroup>
      </Section>

      <View style={styles.footNote}>
        <Sparkles size={16} color={c.textSubtle} />
        <Text variant="caption" color="textMuted" style={styles.flex}>
          O plano se ajusta sozinho conforme você estuda. Volte amanhã para ver a meta andar.
        </Text>
      </View>

      <Button
        label="Ir para a trilha"
        variant="secondary"
        icon={ArrowRight}
        onPress={() => router.push({ pathname: '/roadmap/[id]', params: { id: track.roadmap.id } })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  week: { flexDirection: 'row', alignItems: 'center', gap: space.lg, padding: space.lg, borderWidth: 1, borderRadius: radius.lg },
  footNote: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.xs },
});
