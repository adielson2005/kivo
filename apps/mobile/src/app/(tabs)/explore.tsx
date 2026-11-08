import { useRouter } from 'expo-router';
import { BookA, ChevronRight, Cpu, Database, Palette, Shield, Sparkles } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { MascotHead } from '@/components/mascot/Mascot';
import { Chip } from '@/components/ui/Choice';
import { IconTile, ListGroup, ListRow } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { Section, Tag } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { SearchField } from '@/components/ui/TextField';
import { terms } from '@/content/dictionary';
import { type AreaId, areas, professions } from '@/content/professions';
import { normalize } from '@/domain/search';
import { useTheme } from '@/theme/ThemeProvider';
import { gutter, radius, space } from '@/theme/tokens';

const areaIcon = { dev: Cpu, ai: Sparkles, security: Shield, infra: Database, other: Palette } as const;

export default function ExploreScreen() {
  const router = useRouter();
  const { c, tone } = useTheme();
  const [query, setQuery] = useState('');
  const [area, setArea] = useState<AreaId | null>(null);

  const filtered = useMemo(() => {
    const q = normalize(query);
    return professions.filter(
      (p) =>
        (!area || p.area === area) &&
        (!q || normalize(p.name).includes(q) || normalize(p.oneLiner).includes(q)),
    );
  }, [query, area]);

  return (
    <Screen gap={space['2xl']}>
      <View style={styles.head}>
        <Text variant="eyebrow" color="textMuted">
          Explorar
        </Text>
        <Text variant="title" accessibilityRole="header">
          Descubra carreiras em tecnologia
        </Text>
        <Text variant="callout" color="textMuted">
          {professions.length} profissões, cada uma com roadmap, ferramentas e projetos. Todas gratuitas.
        </Text>
      </View>

      <Pressable
        testID="explore-dictionary"
        accessibilityRole="button"
        accessibilityLabel={`Dicionário tecnológico, ${terms.length} termos`}
        onPress={() => router.push('/dictionary')}
        style={({ pressed }) => [styles.dict, { backgroundColor: pressed ? c.heroRaised : c.hero }]}>
        <View style={[styles.dictIcon, { backgroundColor: c.accent }]}>
          <BookA size={22} color={c.onAccent} strokeWidth={2.4} />
        </View>
        <View style={styles.flex}>
          <Text variant="subheading" color={c.onHero}>
            Dicionário tecnológico
          </Text>
          <Text variant="caption" color={c.onHeroMuted}>
            {terms.length} termos · explicação simples e técnica · 5 idiomas
          </Text>
        </View>
        <ChevronRight size={20} color={c.onHeroMuted} />
      </Pressable>

      <View style={styles.filters}>
        <SearchField value={query} onChange={setQuery} placeholder="Buscar profissão" testID="explore-search" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
          <Chip label="Todas" selected={!area} onPress={() => setArea(null)} />
          {areas.map((a) => (
            <Chip key={a.id} label={a.name} selected={area === a.id} onPress={() => setArea(area === a.id ? null : a.id)} />
          ))}
        </ScrollView>
      </View>

      {filtered.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: c.surfaceMuted }]}>
          <MascotHead size={56} face="think" />
          <Text variant="bodyStrong">Nenhuma profissão encontrada</Text>
          <Text variant="callout" color="textMuted">
            Tente outra palavra ou limpe os filtros. Ex.: “dados”, “segurança”, “design”.
          </Text>
        </View>
      ) : (
        areas
          .filter((a) => filtered.some((p) => p.area === a.id))
          .map((a) => {
            const t = tone(a.category);
            const Icon = areaIcon[a.id];
            const list = filtered.filter((p) => p.area === a.id);
            return (
              <Section key={a.id} eyebrow={`${a.name} · ${list.length}`}>
                <ListGroup>
                  {list.map((p) => (
                    <ListRow
                      key={p.id}
                      testID={`profession-${p.id}`}
                      title={p.name}
                      subtitle={p.oneLiner}
                      leading={
                        <IconTile bg={t.soft}>
                          <Icon size={18} color={t.ink} />
                        </IconTile>
                      }
                      meta={p.detail ? <Tag label="Perfil completo" bg={t.soft} fg={t.ink} style={styles.full} /> : null}
                      onPress={() => router.push({ pathname: '/career/[id]', params: { id: p.id } })}
                    />
                  ))}
                </ListGroup>
              </Section>
            );
          })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { gap: space.xs },
  dict: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg },
  dictIcon: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  filters: { gap: space.md },
  bleed: { marginHorizontal: -gutter },
  chips: { paddingHorizontal: gutter, gap: space.sm },
  empty: { padding: space.xl, borderRadius: radius.lg, gap: space.xs },
  full: { marginTop: space.xs },
});
