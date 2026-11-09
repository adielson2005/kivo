import { useLocalSearchParams, useRouter } from 'expo-router';
import { Star } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ListenButton } from '@/components/learning/ListenButton';
import { MascotSay, MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Chip, Segmented } from '@/components/ui/Choice';
import { IconButton } from '@/components/ui/IconButton';
import { ListGroup, ListRow } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { Section, Tag } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { termById } from '@/content/dictionary';
import { professionById } from '@/content/professions';
import { rewards } from '@/services/rewards';
import { useIsSaved, useLibrary } from '@/store/library';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export default function TermScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c, tone } = useTheme();
  const term = termById(id);
  const saved = useIsSaved('term', id);
  const toggle = useLibrary((s) => s.toggle);
  const preferred = usePreferences((s) => s.termLanguage);
  const [mode, setMode] = useState<'simple' | 'technical'>('simple');

  useEffect(() => {
    if (term) rewards.termViewed(term.id);
  }, [term]);

  if (!term) {
    return (
      <Screen topBar={<TopBar title="Dicionário" fallbackHref="/dictionary" />}>
        <MascotSay pose="think" text="Não encontrei este termo. Ele pode ter sido renomeado — volte e busque de novo." />
        <Button label="Abrir o dicionário" onPress={() => router.replace('/dictionary')} />
      </Screen>
    );
  }

  const translations = [
    { id: 'pt', label: 'Português', value: term.name },
    { id: 'en', label: 'Inglês', value: term.translations.en },
    { id: 'es', label: 'Espanhol', value: term.translations.es },
    { id: 'fr', label: 'Francês', value: term.translations.fr },
    { id: 'zh', label: 'Mandarim', value: `${term.translations.zh.hanzi}  ·  ${term.translations.zh.pinyin}` },
  ];

  return (
    <Screen
      topBar={
        <TopBar
          fallbackHref="/dictionary"
          right={
            <IconButton
              icon={Star}
              label={saved ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
              active={saved}
              onPress={() => {
                toggle('term', term.id);
                rewards.librarySaved();
              }}
              testID="term-favorite"
            />
          }
        />
      }
      gap={space['2xl']}>
      <View style={styles.head}>
        <Tag label={term.category} bg={tone('ai').soft} fg={tone('ai').ink} />
        <Text variant="display" accessibilityRole="header">
          {term.name}
        </Text>
        {term.pronunciation ? (
          <Text variant="caption" color="textMuted">
            Pronúncia aproximada: {term.pronunciation}
          </Text>
        ) : null}
      </View>

      <View style={styles.block}>
        <Segmented
          label="Tipo de explicação"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'simple', label: 'Explicação simples' },
            { value: 'technical', label: 'Explicação técnica' },
          ]}
        />
        {mode === 'simple' ? (
          // Na explicação simples, quem explica é o mascote.
          <MascotTip face="happy" text={term.simple} textStyle={styles.def} testID="term-definition">
            <ListenButton text={`${term.name}. ${term.simple} Exemplo: ${term.example}`} />
          </MascotTip>
        ) : (
          <View style={styles.block}>
            <Text variant="body" style={styles.def} testID="term-definition">
              {term.technical}
            </Text>
            <ListenButton text={`${term.name}. ${term.technical}`} />
          </View>
        )}
      </View>

      <View style={[styles.example, { backgroundColor: c.surfaceMuted }]}>
        <Text variant="eyebrow" color="textMuted">
          Exemplo
        </Text>
        <Text variant="callout">{term.example}</Text>
      </View>

      <Section eyebrow="Em outros idiomas">
        <ListGroup>
          {translations.map((t) => (
            <ListRow
              key={t.id}
              dense
              title={t.value}
              subtitle={t.label}
              trailing={t.id === preferred ? <Tag label="Seu idioma de consulta" bg={c.primarySoft} fg={c.primary} /> : null}
            />
          ))}
        </ListGroup>
      </Section>

      {term.related.length > 0 ? (
        <Section eyebrow="Termos relacionados">
          <View style={styles.chips}>
            {term.related.map((rid) => {
              const r = termById(rid);
              return r ? (
                <Chip key={rid} label={r.name} onPress={() => router.push({ pathname: '/dictionary/[id]', params: { id: rid } })} />
              ) : null;
            })}
          </View>
        </Section>
      ) : null}

      {term.professions.length > 0 ? (
        <Section eyebrow="Quem usa no dia a dia">
          <View style={styles.chips}>
            {term.professions.map((pid) => {
              const p = professionById(pid);
              return p ? (
                <Chip key={pid} label={p.name} onPress={() => router.push({ pathname: '/career/[id]', params: { id: pid } })} />
              ) : null;
            })}
          </View>
        </Section>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.sm, paddingTop: space.sm },
  block: { gap: space.lg },
  def: { fontSize: 17, lineHeight: 27 },
  example: { borderRadius: radius.md, padding: space.lg, gap: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
