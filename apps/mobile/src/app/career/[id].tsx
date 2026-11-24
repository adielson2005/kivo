import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Bookmark, Check, Hammer } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { MascotSay, MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Section, Tag } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { professionById } from '@/content/live';
import { areaById } from '@/content/professions';
import { roadmapFor } from '@/content/roadmaps';
import { rewards } from '@/services/rewards';
import { useIsSaved, useLibrary } from '@/store/library';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

function Bullets({ items, color }: { items: string[]; color: string }) {
  return (
    <View style={styles.bullets}>
      {items.map((i) => (
        <View key={i} style={styles.bullet}>
          <View style={[styles.dot, { backgroundColor: color }]} />
          <Text variant="callout" style={styles.flex}>
            {i}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Pills({ items, bg, fg }: { items: string[]; bg: string; fg: string }) {
  return (
    <View style={styles.pills}>
      {items.map((i) => (
        <Tag key={i} label={i} bg={bg} fg={fg} />
      ))}
    </View>
  );
}

export default function CareerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c, tone } = useTheme();
  const profession = professionById(id);
  const saved = useIsSaved('profession', id);
  const toggle = useLibrary((s) => s.toggle);

  useEffect(() => {
    if (profession) rewards.professionViewed(profession.id);
  }, [profession]);

  if (!profession) {
    return (
      <Screen topBar={<TopBar title="Profissão" fallbackHref="/explore" />}>
        <MascotSay pose="think" text="Não encontrei esta profissão. Vamos procurar outra em Explorar?" />
        <Button label="Voltar para Explorar" onPress={() => router.replace('/explore')} />
      </Screen>
    );
  }

  const area = areaById(profession.area);
  const t = tone(area.category);
  const d = profession.detail;
  const roadmap = roadmapFor(profession.id);
  // Etapas reais do roadmap por nível (inclui os Fundamentos compartilhados).
  const byLevel = (['Básico', 'Intermediário', 'Avançado'] as const).map((l) => ({
    level: l,
    count: (roadmap?.stages ?? []).filter((st) => st.level === l).reduce((n, st) => n + st.nodes.length, 0),
  }));

  return (
    <Screen
      topBar={
        <TopBar
          fallbackHref="/explore"
          right={
            <IconButton
              icon={Bookmark}
              label={saved ? 'Remover da biblioteca' : 'Salvar na biblioteca'}
              active={saved}
              onPress={() => {
                toggle('profession', profession.id);
                rewards.librarySaved();
              }}
              testID="career-save"
            />
          }
        />
      }
      footer={
        <Button
          label="Abrir roadmap interativo"
          icon={ArrowRight}
          onPress={() => router.push({ pathname: '/roadmap/[id]', params: { id: profession.id } })}
          testID="career-roadmap"
        />
      }
      gap={space['2xl']}>
      <View style={styles.head}>
        <Tag label={area.name} bg={t.soft} fg={t.ink} />
        <Text variant="display" accessibilityRole="header">
          {profession.name}
        </Text>
        <Text variant="body" color="textMuted">
          {d?.description ?? profession.oneLiner}
        </Text>
      </View>

      {/* Níveis do caminho */}
      <View style={[styles.levels, { borderColor: c.border }]}>
        {byLevel.map((l, i) => (
          <View
            key={l.level}
            accessible
            accessibilityLabel={`${l.count} etapas no nível ${l.level}`}
            style={[styles.levelCol, i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: c.border }]}>
            <Text variant="heading">
              {l.count}{' '}
              <Text variant="small" color="textMuted">
                etapas
              </Text>
            </Text>
            <Text variant="small" color="textMuted" numberOfLines={1} adjustsFontSizeToFit>
              {l.level}
            </Text>
          </View>
        ))}
      </View>

      <MascotTip
        face="happy"
        text={`Não precisa saber nada antes. O caminho de **${profession.name}** começa pelos Fundamentos, com aulas curtas, jogos e provas, no seu ritmo.`}
        testID="career-mascot"
      />

      {d ? (
        <>
          <Section eyebrow="O que faz no dia a dia">
            <Bullets items={d.responsibilities} color={t.fg} />
          </Section>
          <Section eyebrow="Tecnologias">
            <Pills items={d.technologies} bg={t.soft} fg={t.ink} />
          </Section>
          <Section eyebrow="Ferramentas">
            <Pills items={d.tools} bg={c.surfaceMuted} fg={c.text} />
          </Section>
          <Section eyebrow="Habilidades">
            <Bullets items={d.skills} color={c.accent} />
          </Section>
          <Section eyebrow="Pré-requisitos">
            <Text variant="callout">{d.prerequisites.join(' · ')}</Text>
          </Section>
          <Section eyebrow="Projetos do caminho">
            <View style={styles.bullets}>
              {d.projects.map((p) => (
                <View key={p} style={[styles.project, { backgroundColor: c.surface, borderColor: c.border }]}>
                  <Hammer size={18} color={c.textMuted} />
                  <Text variant="callout" style={styles.flex}>
                    {p}
                  </Text>
                </View>
              ))}
            </View>
          </Section>
          <Section eyebrow="Competências que você adquire">
            <View style={styles.bullets}>
              {d.competences.map((comp) => (
                <View key={comp} style={styles.bullet}>
                  <Check size={18} color={c.success} strokeWidth={3} />
                  <Text variant="callout" style={styles.flex}>
                    {comp}
                  </Text>
                </View>
              ))}
            </View>
          </Section>
        </>
      ) : (
        <View style={[styles.note, { backgroundColor: c.surfaceMuted }]}>
          <Text variant="bodyStrong">Perfil completo em produção</Text>
          <Text variant="callout" color="textMuted">
            Responsabilidades, ferramentas e projetos desta carreira estão sendo revisados por especialistas antes da publicação. O
            roadmap já mostra o caminho: Fundamentos de Programação + a base da área de {area.name.toLowerCase()}.
          </Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { gap: space.sm, paddingTop: space.sm },
  levels: { flexDirection: 'row', borderWidth: 1, borderRadius: radius.lg, paddingVertical: space.md },
  levelCol: { flex: 1, alignItems: 'center', gap: 2 },
  bullets: { gap: space.sm },
  bullet: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 8 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  project: { flexDirection: 'row', gap: space.md, alignItems: 'center', padding: space.md, borderRadius: radius.md, borderWidth: 1 },
  note: { borderRadius: radius.lg, padding: space.lg, gap: space.xs },
});
