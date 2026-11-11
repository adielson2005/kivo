import { useRouter } from 'expo-router';
import { BookA, ChevronRight, Cpu, Database, Palette, Shield, Sparkles } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Mascot, MascotHead } from '@/components/mascot/Mascot';
import { Chip } from '@/components/ui/Choice';
import { IconTile, ListGroup, ListRow } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { Section, Tag } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { SearchField } from '@/components/ui/TextField';
import { useContent } from '@/content/live';
import { type AreaId, areas } from '@/content/professions';
import { normalize } from '@/domain/search';
import { useLayout } from '@/hooks/useLayout';
import { useTheme } from '@/theme/ThemeProvider';
import { gutter, radius, space } from '@/theme/tokens';

/** Distribui as áreas entre colunas equilibrando a altura (cada profissão conta uma linha). */
function splitColumns<T extends { list: unknown[] }>(groups: T[], count: number): T[][] {
  const cols: T[][] = Array.from({ length: count }, () => []);
  const heights = new Array<number>(count).fill(0);
  for (const g of groups) {
    const i = heights.indexOf(Math.min(...heights));
    cols[i].push(g);
    heights[i] += g.list.length + 1;
  }
  return cols;
}

const areaIcon = { dev: Cpu, ai: Sparkles, security: Shield, infra: Database, other: Palette } as const;

export default function ExploreScreen() {
  const router = useRouter();
  const { c, tone } = useTheme();
  const [query, setQuery] = useState('');
  const [area, setArea] = useState<AreaId | null>(null);
  const { desktop } = useLayout();
  const { professions, terms } = useContent();

  const filtered = useMemo(() => {
    const q = normalize(query);
    return professions.filter(
      (p) =>
        (!area || p.area === area) &&
        (!q || normalize(p.name).includes(q) || normalize(p.oneLiner).includes(q)),
    );
  }, [professions, query, area]);

  const groups = areas
    .map((a) => ({ area: a, list: filtered.filter((p) => p.area === a.id) }))
    .filter((g) => g.list.length > 0);

  const chips = (
    <>
      <Chip label="Todas" selected={!area} onPress={() => setArea(null)} />
      {areas.map((a) => (
        <Chip key={a.id} label={a.name} selected={area === a.id} onPress={() => setArea(area === a.id ? null : a.id)} />
      ))}
    </>
  );

  return (
    <Screen gap={space['2xl']} width="wide">
      <View style={styles.headRow}>
        <View style={[styles.head, styles.flex]}>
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
        {/* O mascote aponta para as carreiras: no desktop de corpo inteiro, no celular só a cabeça. */}
        {desktop ? <Mascot pose="point" size={132} /> : <MascotHead size={60} face="curious" />}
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
        {desktop ? (
          // No desktop cabem todos: sem rolagem horizontal escondida.
          <View style={styles.chipWrap}>{chips}</View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
            {chips}
          </ScrollView>
        )}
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
        <View style={desktop ? styles.columns : styles.stack}>
          {splitColumns(groups, desktop ? 2 : 1).map((col, i) => (
            <View key={i} style={styles.column}>
              {col.map(({ area: a, list }) => {
                const t = tone(a.category);
                const Icon = areaIcon[a.id];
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
              })}
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { gap: space.xs },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  dict: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg },
  dictIcon: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  filters: { gap: space.md },
  bleed: { marginHorizontal: -gutter },
  chips: { paddingHorizontal: gutter, gap: space.sm },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  stack: { gap: space['2xl'] },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: space['3xl'] },
  column: { flex: 1, minWidth: 0, gap: space['2xl'] },
  empty: { padding: space.xl, borderRadius: radius.lg, gap: space.xs },
  full: { marginTop: space.xs },
});
