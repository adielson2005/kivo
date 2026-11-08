import { Check, Clock, Route } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { MascotTip } from '@/components/mascot/Mascot';
import { OnboardingFrame } from '@/components/onboarding/OnboardingFrame';
import { IconTile, ListGroup, ListRow } from '@/components/ui/List';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { fundamentalsRoadmap } from '@/content/roadmaps';
import { professionById } from '@/content/professions';
import { recommend } from '@/domain/recommendation';
import { useProfile } from '@/store/profile';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/** Recomendação de trilha: o porquê de cada escolha fica visível. */
export default function PlanStep() {
  const { c, tone } = useTheme();
  const profile = useProfile();
  const rec = recommend(profile);
  const profession = professionById(rec.professionId);

  return (
    <OnboardingFrame
      step={5}
      eyebrow="Seu plano"
      title={profile.nickname ? `Pronto, ${profile.nickname}. Seu caminho começa aqui.` : 'Pronto. Seu caminho começa aqui.'}
      cta="Começar minha trilha"
      onNext={profile.completeOnboarding}>
      <MascotTip
        face="joy"
        text="Montei este plano com as suas respostas. Nada fica bloqueado: dá para mudar de caminho quando quiser."
      />
      <View style={[styles.track, { backgroundColor: c.hero }]}>
        <View style={styles.trackHead}>
          <Route size={22} color={c.accent} />
          <Text variant="eyebrow" color={c.onHeroMuted}>
            Primeira trilha
          </Text>
        </View>
        <Text variant="title" color={c.onHero}>
          {fundamentalsRoadmap.title}
        </Text>
        <Text variant="callout" color={c.onHeroMuted}>
          {rec.skipBasics ? 'Começando pelos desafios — você já domina a base.' : 'Começando do zero, com exemplos do dia a dia.'}
        </Text>
        {profession ? (
          <View style={[styles.then, { borderTopColor: 'rgba(255,255,255,0.12)' }]}>
            <Text variant="caption" color={c.onHeroMuted}>
              Depois, explore
            </Text>
            <Text variant="subheading" color={c.onHero}>
              {profession.name}
            </Text>
          </View>
        ) : null}
      </View>

      <Section eyebrow="Por que este plano">
        <View style={styles.reasons}>
          {rec.reasons.map((r) => (
            <View key={r} style={styles.reason}>
              <Check size={18} color={c.success} strokeWidth={3} />
              <Text variant="callout" style={styles.flex}>
                {r}
              </Text>
            </View>
          ))}
        </View>
      </Section>

      <Section eyebrow="Primeiras atividades">
        <ListGroup>
          {rec.firstActivities.map((a, i) => (
            <ListRow
              key={a.title}
              title={a.title}
              subtitle={a.detail}
              leading={
                <IconTile bg={i === 0 ? c.accentSoft : tone('logic').soft} sizePx={36}>
                  <Text variant="bodyStrong" color={i === 0 ? c.accent : tone('logic').ink}>
                    {i + 1}
                  </Text>
                </IconTile>
              }
            />
          ))}
        </ListGroup>
      </Section>

      <View style={styles.meta}>
        <Clock size={16} color={c.textMuted} />
        <Text variant="caption" color="textMuted" style={styles.flex}>
          Meta: {profile.dailyMinutes} min por dia · Plano Free: todas as profissões, roadmaps, aulas e jogos.
        </Text>
      </View>
    </OnboardingFrame>
  );
}

const styles = StyleSheet.create({
  track: { borderRadius: radius.lg, padding: space.xl, gap: space.sm },
  trackHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  then: { borderTopWidth: 1, marginTop: space.sm, paddingTop: space.md, gap: 2 },
  reasons: { gap: space.md },
  reason: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  flex: { flex: 1 },
  meta: { flexDirection: 'row', gap: space.sm, alignItems: 'center', paddingTop: space.sm },
});
