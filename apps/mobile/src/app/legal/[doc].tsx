import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ListenButton } from '@/components/learning/ListenButton';
import { spoken } from '@/domain/spoken';
import { Screen } from '@/components/ui/Screen';
import { TextLink } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { type LegalDoc, legalDocs, TERMS_DATE_LABEL } from '@/content/legal';
import { useSession } from '@/store/session';
import { space } from '@/theme/tokens';

/**
 * Termos de Uso e Política de Privacidade. Abertas para todos (inclusive antes de criar a
 * conta, pela caixinha do cadastro), em /legal/terms e /legal/privacy.
 */
export default function LegalScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ doc: string }>();
  const doc: LegalDoc = params.doc === 'terms' ? 'terms' : 'privacy';
  const other: LegalDoc = doc === 'terms' ? 'privacy' : 'terms';
  const signedIn = useSession((s) => s.session !== null);
  const page = legalDocs[doc];

  return (
    <Screen topBar={<TopBar title={page.title} fallbackHref={signedIn ? '/privacy' : '/login'} width="narrow" />} gap={space.xl}>
      <View style={styles.head}>
        <Text variant="title" accessibilityRole="header">
          {page.title}
        </Text>
        <Text variant="small" color="textMuted">
          Versão de {TERMS_DATE_LABEL}
        </Text>
        <Text variant="body" color="textMuted">
          {page.intro}
        </Text>
        <View style={styles.listen}>
          <ListenButton key={doc} text={spoken.legal.intro(page)} label="Ouvir a introdução" />
        </View>
      </View>

      {page.sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <View style={styles.sectionHead}>
            <Text variant="heading" accessibilityRole="header" style={styles.sectionTitle}>
              {section.title}
            </Text>
            <ListenButton
              compact
              text={spoken.legal.section(section)}
              accessibilityLabel={`Ouvir: ${section.title}`}
            />
          </View>
          {section.paragraphs.map((p) => (
            <Text key={p.slice(0, 40)} variant="body" style={styles.paragraph}>
              {p}
            </Text>
          ))}
        </View>
      ))}

      <View style={styles.footer}>
        <TextLink
          label={`Ler também: ${legalDocs[other].title}`}
          onPress={() => router.replace(other === 'terms' ? '/legal/terms' : '/legal/privacy')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.sm },
  section: { gap: space.sm },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  sectionTitle: { flex: 1 },
  listen: { alignItems: 'flex-start' },
  paragraph: { lineHeight: 24 },
  footer: { paddingTop: space.md, alignItems: 'flex-start' },
});
