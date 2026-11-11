import { useRouter } from 'expo-router';
import { Star } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { translationFor } from '@/components/learning/RichText';
import { MascotHead, MascotTip } from '@/components/mascot/Mascot';
import { Chip } from '@/components/ui/Choice';
import { ListGroup, ListRow } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { Section, TextLink } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { SearchField } from '@/components/ui/TextField';
import { TopBar } from '@/components/ui/TopBar';
import { type TermCategory, termCategories } from '@/content/dictionary';
import { useContent } from '@/content/live';
import { searchTerms } from '@/domain/search';
import { useLibrary } from '@/store/library';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme/ThemeProvider';
import { gutter, radius, space } from '@/theme/tokens';

export default function DictionaryScreen() {
  const router = useRouter();
  const { c } = useTheme();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<TermCategory | null>(null);
  const history = useLibrary((s) => s.termHistory);
  const favorites = useLibrary((s) => s.favoriteTerms);
  const clearHistory = useLibrary((s) => s.clearTermHistory);
  const lang = usePreferences((s) => s.termLanguage);

  const { terms } = useContent();

  const results = useMemo(() => searchTerms(terms, query, category), [terms, query, category]);
  const browsing = !query && !category;

  const open = (id: string) => router.push({ pathname: '/dictionary/[id]', params: { id } });

  return (
    <Screen topBar={<TopBar title="Dicionário" fallbackHref="/explore" />} gap={space.xl}>
      <View style={styles.head}>
        <Text variant="title" accessibilityRole="header">
          Toda palavra técnica, explicada
        </Text>
        <Text variant="callout" color="textMuted">
          Busque em português, inglês, espanhol, francês ou mandarim (com pinyin).
        </Text>
      </View>

      <MascotTip
        face="wink"
        size={40}
        text="Travou numa palavra? Procure aqui. Eu explico **do jeito simples** primeiro — o técnico fica para quando você quiser."
      />

      <SearchField value={query} onChange={setQuery} placeholder="Buscar termo (ex.: API, 变量, loop)" testID="dictionary-search" />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
        <Chip label="Todas" selected={!category} onPress={() => setCategory(null)} />
        {termCategories.map((cat) => (
          <Chip key={cat} label={cat} selected={category === cat} onPress={() => setCategory(category === cat ? null : cat)} />
        ))}
      </ScrollView>

      {browsing && history.length > 0 ? (
        <Section eyebrow="Consultados recentemente" action={{ label: 'Limpar', onPress: clearHistory }}>
          <View style={styles.recent}>
            {history.slice(0, 8).map((id) => {
              const t = terms.find((x) => x.id === id);
              return t ? <Chip key={id} label={t.name} onPress={() => open(id)} /> : null;
            })}
          </View>
        </Section>
      ) : null}

      <Section eyebrow={browsing ? `Todos os termos · ${results.length}` : `${results.length} resultado${results.length === 1 ? '' : 's'}`}>
        {results.length === 0 ? (
          <View style={[styles.empty, { backgroundColor: c.surfaceMuted }]}>
            <MascotHead size={56} face="think" />
            <Text variant="bodyStrong">Nenhum termo encontrado</Text>
            <Text variant="callout" color="textMuted">
              O dicionário cresce toda semana. Confira a grafia ou tente o termo em inglês.
            </Text>
            <TextLink label="Limpar busca" onPress={() => { setQuery(''); setCategory(null); }} />
          </View>
        ) : (
          <ListGroup>
            {results.map((t) => (
              <ListRow
                key={t.id}
                testID={`term-${t.id}`}
                title={t.name}
                subtitle={t.simple}
                meta={
                  <Text variant="eyebrow" color="textSubtle" style={styles.translation} numberOfLines={1}>
                    {lang.toUpperCase()} · {translationFor(t, lang).value}
                  </Text>
                }
                trailing={favorites.includes(t.id) ? <Star size={16} color={c.accent} fill={c.accent} /> : null}
                onPress={() => open(t.id)}
              />
            ))}
          </ListGroup>
        )}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.xs },
  bleed: { marginHorizontal: -gutter },
  chips: { paddingHorizontal: gutter, gap: space.sm },
  recent: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  translation: { marginTop: 4, textTransform: 'none', letterSpacing: 0.4 },
  empty: { padding: space.xl, borderRadius: radius.lg, gap: space.xs },
});
