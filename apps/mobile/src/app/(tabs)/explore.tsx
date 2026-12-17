import { useRouter } from 'expo-router';
import { BookA, Briefcase, ChevronRight, Hammer } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MascotHead } from '@/components/mascot/Mascot';
import { HolidayGarland } from '@/components/natal/HolidayGarland';
import { FilterBar } from '@/components/ui/Choice';
import { ListGroup, ListRow } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { Section, Tag } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { SearchField } from '@/components/ui/TextField';
import { useContent } from '@/content/live';
import { type AreaId, areas } from '@/content/professions';
import { normalize } from '@/domain/search';
import { useLayout } from '@/hooks/useLayout';
import { isHovered } from '@/lib/interaction';
import { isHolidaySeason } from '@/lib/season';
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


export default function ExploreScreen() {
  const router = useRouter();
  const { c } = useTheme();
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

  const filterOptions = [{ value: 'all', label: 'Todas' }, ...areas.map((a) => ({ value: a.id, label: a.name }))];
  const chips = (
    <FilterBar
      label="Filtrar por área"
      options={filterOptions}
      value={area ?? 'all'}
      onChange={(v) => setArea(v === 'all' || v === area ? null : (v as AreaId))}
      wrap={desktop}
      style={desktop ? undefined : styles.bleed}
      contentStyle={desktop ? undefined : styles.chips}
    />
  );

  return (
    <Screen gap={space['2xl']} width="wide">
      {isHolidaySeason() ? <HolidayGarland charm="bauble" /> : null}
      <View style={styles.headRow}>
        <View style={[styles.head, styles.flex]}>
          <Text variant="title" accessibilityRole="header">
            Explorar
          </Text>
          <Text variant="callout" color="textMuted">
            {professions.length} profissões, cada uma com roadmap, ferramentas e projetos.
          </Text>
        </View>
      </View>

      <Pressable
        testID="explore-dictionary"
        accessibilityRole="button"
        accessibilityLabel={`Dicionário tecnológico, ${terms.length} termos`}
        onPress={() => router.push('/dictionary')}
        style={(s) => [
          styles.dict,
          { backgroundColor: s.pressed || isHovered(s) ? c.surfaceMuted : c.surface, borderColor: c.border },
        ]}>
        <View style={[styles.dictIcon, { backgroundColor: c.surfaceMuted }]}>
          <BookA size={20} color={c.text} strokeWidth={2} />
        </View>
        <View style={styles.flex}>
          <Text variant="bodyStrong">Dicionário tecnológico</Text>
          <Text variant="caption" color="textMuted">
            {terms.length} termos em 5 idiomas
          </Text>
        </View>
        <ChevronRight size={18} color={c.textSubtle} />
      </Pressable>

      <Pressable
        testID="explore-first-job"
        accessibilityRole="button"
        accessibilityLabel="Trilha Primeiro emprego em tech: guia do zero ao primeiro trampo"
        onPress={() => router.push('/first-job')}
        style={(s) => [
          styles.dict,
          { backgroundColor: c.accentSoft, borderColor: c.accent, opacity: s.pressed || isHovered(s) ? 0.85 : 1 },
        ]}>
        <View style={[styles.dictIcon, { backgroundColor: c.accent }]}>
          <Briefcase size={20} color={c.onAccent} strokeWidth={2} />
        </View>
        <View style={styles.flex}>
          <Text variant="bodyStrong">Primeiro emprego em tech</Text>
          <Text variant="caption" color="textMuted">
            Guia prático do zero ao primeiro trampo — com checklist
          </Text>
        </View>
        <ChevronRight size={18} color={c.accent} />
      </Pressable>

      <Pressable
        testID="explore-projects"
        accessibilityRole="button"
        accessibilityLabel="Projetos práticos guiados para construir e pôr no portfólio"
        onPress={() => router.push('/projects')}
        style={(s) => [styles.dict, { backgroundColor: s.pressed || isHovered(s) ? c.surfaceMuted : c.surface, borderColor: c.border }]}>
        <View style={[styles.dictIcon, { backgroundColor: c.surfaceMuted }]}>
          <Hammer size={20} color={c.text} strokeWidth={2} />
        </View>
        <View style={styles.flex}>
          <Text variant="bodyStrong">Projetos práticos</Text>
          <Text variant="caption" color="textMuted">
            Mini-projetos reais, passo a passo, para o seu portfólio
          </Text>
        </View>
        <ChevronRight size={18} color={c.textSubtle} />
      </Pressable>

      <View style={styles.filters}>
        <SearchField value={query} onChange={setQuery} placeholder="Buscar profissão" testID="explore-search" />
        {/* No desktop cabem todos (quebram em linhas); no celular, rolam para o lado. */}
        {chips}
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
                return (
                  <Section key={a.id} eyebrow={`${a.name} · ${list.length}`}>
                    <ListGroup>
                      {list.map((p) => (
                        <ListRow
                          key={p.id}
                          testID={`profession-${p.id}`}
                          title={p.name}
                          subtitle={p.oneLiner}
                          meta={p.detail ? <Tag label="Perfil completo" bg={c.surfaceMuted} fg={c.textMuted} style={styles.full} /> : null}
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
  dict: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, paddingRight: space.lg, borderRadius: radius.lg, borderWidth: 1 },
  dictIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  filters: { gap: space.md },
  bleed: { marginHorizontal: -gutter },
  chips: { paddingHorizontal: gutter },
  stack: { gap: space['2xl'] },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: space['3xl'] },
  column: { flex: 1, minWidth: 0, gap: space['2xl'] },
  empty: { padding: space.xl, borderRadius: radius.lg, gap: space.xs },
  full: { marginTop: space.xs },
});
