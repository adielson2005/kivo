import { useRouter } from 'expo-router';
import { Award, CheckCircle2, Share2, Sparkles } from 'lucide-react-native';
import { Share, StyleSheet, View } from 'react-native';

import { KivoSymbol } from '@/components/brand/Logo';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { assessmentsOf, useContent } from '@/content/live';
import { areas } from '@/content/professions';
import { achievements } from '@/domain/achievements';
import { buildPortfolio, shareablePortfolioText } from '@/domain/portfolio';
import { useStats, useTrack } from '@/hooks/useTrack';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Portfólio Kivo: uma credencial compartilhável, montada só com o que o aluno concluiu.
 * Útil para mostrar a recrutador, família ou ONG parceira — sem inventar nada.
 */
export default function PortfolioScreen() {
  const router = useRouter();
  const { c } = useTheme();
  const nickname = useProfile((s) => s.nickname);
  const stats = useStats();
  const track = useTrack();
  const completedLessons = useProgress((s) => s.completedLessons);
  const unlockedAch = useProgress((s) => s.achievements);
  const all = useContent();

  const assessmentIds = new Set(assessmentsOf(all).map((a) => a.id));
  const assessmentsPassed = Object.keys(completedLessons).filter((id) => assessmentIds.has(id)).length;
  const lessonsOnly = Object.keys(completedLessons).filter((id) => !assessmentIds.has(id)).length;
  const achTitles = achievements.filter((a) => unlockedAch[a.id]).map((a) => a.title);
  const focusArea = areas.find((a) => a.id === track.profession?.area)?.name ?? null;

  const input = {
    nickname,
    level: stats.level.level,
    xp: stats.xp,
    streak: stats.streak,
    lessons: lessonsOnly,
    assessments: assessmentsPassed,
    games: stats.gameLevels,
    terms: stats.terms,
    achievements: achTitles,
    focusArea,
    professionName: track.profession?.name ?? null,
    now: new Date(),
  };
  const p = buildPortfolio(input);
  const empty = p.completed === 0 && stats.xp === 0;

  const share = async () => {
    try {
      await Share.share({ message: shareablePortfolioText(input) });
    } catch {
      // Compartilhamento cancelado — sem ação.
    }
  };

  return (
    <Screen topBar={<TopBar title="Meu portfólio" />} gap={space.xl}>
      {/* Credencial */}
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.cardTop}>
          <KivoSymbol size={34} />
          <View style={styles.flex}>
            <Text variant="eyebrow" color="textMuted">
              Portfólio · Kivo Lab
            </Text>
            <Text variant="title" numberOfLines={2}>
              {p.name}
            </Text>
          </View>
        </View>
        <Text variant="callout" color="textMuted">
          {p.tagline}
        </Text>
        <View style={[styles.headline, { backgroundColor: c.accentSoft }]}>
          <Sparkles size={16} color={c.accent} />
          <Text variant="bodyStrong" color="accent">
            {p.headline}
          </Text>
        </View>

        <View style={[styles.statGrid, { borderColor: c.border }]}>
          {p.stats.map((s, i) => (
            <View
              key={s.label}
              style={[styles.stat, { borderColor: c.border }, i % 3 !== 0 && styles.statLeft, i >= 3 && styles.statTop]}>
              <Text variant="heading">{s.label === 'XP' ? s.value.toLocaleString('pt-BR') : s.value}</Text>
              <Text variant="small" color="textMuted">
                {s.label}
              </Text>
            </View>
          ))}
        </View>

        {p.highlights.length > 0 ? (
          <View style={styles.highlights}>
            {p.highlights.map((h) => (
              <View key={h} style={styles.highlight}>
                <CheckCircle2 size={16} color={c.success} />
                <Text variant="caption" style={styles.flex}>
                  {h}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={[styles.cardFoot, { borderTopColor: c.border }]}>
          <Award size={14} color={c.textSubtle} />
          <Text variant="small" color="textMuted">
            Gerado em {p.generatedAt}
          </Text>
        </View>
      </View>

      {empty ? (
        <Text variant="callout" color="textMuted" align="center">
          Conclua aulas, provas e jogos para o seu portfólio ganhar corpo. Ele se atualiza sozinho a cada conquista.
        </Text>
      ) : null}

      <Button label="Compartilhar portfólio" icon={Share2} onPress={share} testID="portfolio-share" />
      <Button
        label={empty ? 'Começar a estudar' : 'Continuar estudando'}
        variant="quiet"
        onPress={() => router.push({ pathname: '/roadmap/[id]', params: { id: track.roadmap.id } })}
      />

      <Text variant="small" color="textMuted" align="center">
        Seu portfólio é feito só com o que você concluiu, no seu aparelho. Você escolhe com quem compartilhar.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderWidth: 1, borderRadius: radius.xl, padding: space.xl, gap: space.lg, borderCurve: 'continuous' },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  headline: { flexDirection: 'row', alignItems: 'center', gap: space.sm, alignSelf: 'flex-start', paddingVertical: space.sm, paddingHorizontal: space.md, borderRadius: radius.full },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1, borderRadius: radius.lg, overflow: 'hidden' },
  stat: { width: '33.3333%', alignItems: 'center', gap: 2, paddingVertical: space.lg },
  statLeft: { borderLeftWidth: StyleSheet.hairlineWidth },
  statTop: { borderTopWidth: StyleSheet.hairlineWidth },
  highlights: { gap: space.sm },
  highlight: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  cardFoot: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingTop: space.md, borderTopWidth: StyleSheet.hairlineWidth },
});
