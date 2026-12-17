import { CheckCircle2, Clock, Share2 } from 'lucide-react-native';
import { Share, StyleSheet, View } from 'react-native';

import { Mascot } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { areas } from '@/content/professions';
import { buildFamilyReport } from '@/domain/familyReport';
import { weeklyPlan } from '@/domain/mentor';
import { useStats, useTrack } from '@/hooks/useTrack';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Relatório semanal para o responsável: resumo acolhedor do progresso da semana, pronto
 * para compartilhar. Só dados locais; nada sai do aparelho sem o responsável enviar.
 */
export default function ParentsReportScreen() {
  const { c } = useTheme();
  const nickname = useProfile((s) => s.nickname);
  const stats = useStats();
  const track = useTrack();
  const activities = useProgress((s) => s.activities);
  const conceptStats = useProgress((s) => s.concepts);
  const streak = useProgress((s) => s.streak);
  const achievements = useProgress((s) => s.achievements);

  const now = new Date();
  const plan = weeklyPlan({
    now,
    dailyMinutes: useProfile.getState().dailyMinutes,
    activities,
    concepts: conceptStats,
    streak,
    next: track.next ? { title: track.next.title, kind: track.next.kind } : null,
  });

  const weekAgo = now.getTime() - 7 * 86_400_000;
  const achievementsThisWeek = Object.values(achievements).filter((iso) => new Date(iso).getTime() >= weekAgo).length;
  const area = areas.find((a) => a.id === track.profession?.area)?.name ?? null;

  const report = buildFamilyReport({
    childName: nickname,
    now,
    goalDays: plan.goalDays,
    studiedDays: plan.studiedDays,
    xpThisWeek: plan.xpThisWeek,
    streak: plan.streak,
    lessons: stats.lessons,
    games: stats.gameLevels,
    terms: stats.terms,
    nextStep: track.next?.title ?? null,
    area,
    achievementsThisWeek,
  });

  const share = async () => {
    try {
      await Share.share({ message: report.shareText });
    } catch {
      // Cancelado.
    }
  };

  return (
    <Screen topBar={<TopBar title="Relatório da semana" fallbackHref="/parents" />} gap={space['2xl']}>
      <View style={[styles.hero, { backgroundColor: c.surfaceMuted }]}>
        <Mascot pose={plan.onTrack ? 'celebrate' : 'point'} size={84} />
        <View style={styles.flex}>
          <Text variant="heading">{report.title}</Text>
          <Text variant="caption" color="textMuted">
            {report.period}
          </Text>
        </View>
      </View>

      <View style={[styles.stats, { borderColor: c.border }]}>
        {[
          { n: `${plan.studiedDays}/${plan.goalDays}`, l: 'dias na meta' },
          { n: plan.xpThisWeek, l: 'XP na semana' },
          { n: plan.streak, l: 'dias seguidos' },
        ].map((s, i) => (
          <View key={s.l} style={[styles.stat, i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: c.border }]}>
            <Text variant="heading">{s.n}</Text>
            <Text variant="small" color="textMuted" numberOfLines={2} style={styles.statLabel}>
              {s.l}
            </Text>
          </View>
        ))}
      </View>

      <Section eyebrow="Destaques">
        <View style={styles.highlights}>
          {report.highlights.map((h) => (
            <View key={h} style={styles.highlight}>
              <CheckCircle2 size={16} color={c.success} />
              <Text variant="caption" style={styles.flex}>
                {h}
              </Text>
            </View>
          ))}
        </View>
      </Section>

      <View style={[styles.encouragement, { backgroundColor: c.primarySoft }]}>
        <Text variant="callout" color="text">
          {report.encouragement}
        </Text>
      </View>

      <Button label="Compartilhar relatório" icon={Share2} onPress={share} testID="parents-report-share" />

      <View style={styles.foot}>
        <Clock size={14} color={c.textSubtle} />
        <Text variant="small" color="textMuted" style={styles.flex}>
          Resumo dos últimos 7 dias, feito no aparelho. Atualiza sozinho conforme a criança estuda.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { flexDirection: 'row', gap: space.lg, alignItems: 'center', padding: space.lg, borderRadius: radius.lg },
  stats: { flexDirection: 'row', borderWidth: 1, borderRadius: radius.lg, paddingVertical: space.md },
  stat: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: space.xs },
  statLabel: { textAlign: 'center' },
  highlights: { gap: space.sm },
  highlight: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  encouragement: { padding: space.lg, borderRadius: radius.lg },
  foot: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.xs },
});
