import { useRouter } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { useState } from 'react';
import { Text as RNText, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { Text, type TextProps } from '@/components/ui/Text';
import type { Term } from '@/content/dictionary';
import { termById } from '@/content/live';
import { parseTerms } from '@/domain/richText';
import { rewards } from '@/services/rewards';
import { usePreferences } from '@/store/preferences';
import { useTheme } from '@/theme/ThemeProvider';
import { fontFamily, radius, space, typography } from '@/theme/tokens';

const langLabel = { en: 'Inglês', es: 'Espanhol', fr: 'Francês', zh: 'Mandarim' } as const;

export function translationFor(term: Term, lang: keyof typeof langLabel) {
  const value = lang === 'zh' ? `${term.translations.zh.hanzi} · ${term.translations.zh.pinyin}` : term.translations[lang];
  return { label: langLabel[lang], value };
}

/**
 * Texto com marcação leve: termos do dicionário tocáveis (abrem a definição sem
 * sair da tela) e `código` inline em fonte mono, sem ligaduras.
 */
export function RichText({ source, ...textProps }: { source: string } & TextProps) {
  const { c } = useTheme();
  const [open, setOpen] = useState<Term | null>(null);
  const segments = parseTerms(source);
  const base = typography[textProps.variant ?? 'body'];
  // Respeita tamanhos ajustados (texto maior / leitura facilitada) vindos de `style`.
  const flat = StyleSheet.flatten(textProps.style) ?? {};
  const fontSize = flat.fontSize ?? base.fontSize;
  const codeStyle = [
    typography.code,
    { fontSize: Math.round(fontSize * 0.9), lineHeight: flat.lineHeight ?? base.lineHeight, color: c.text, backgroundColor: c.surfaceMuted },
  ];

  return (
    <>
      <Text {...textProps}>
        {segments.map((s, i) =>
          s.termId ? (
            // Texto aninhado herda fonte e tamanho do parágrafo; só muda cor e sublinhado.
            <RNText
              key={i}
              accessibilityRole="button"
              accessibilityHint="Abre a definição do termo"
              onPress={() => {
                const term = termById(s.termId!);
                if (!term) return;
                rewards.termViewed(term.id);
                setOpen(term);
              }}
              style={[styles.term, { color: c.primary, textDecorationColor: c.primary }]}>
              {s.text}
            </RNText>
          ) : s.strong ? (
            <RNText key={i} style={styles.strong}>
              {s.text}
            </RNText>
          ) : s.code ? (
            <Text key={i} style={codeStyle}>
              {` ${s.text} `}
            </Text>
          ) : (
            s.text
          ),
        )}
      </Text>
      <TermSheet term={open} onClose={() => setOpen(null)} />
    </>
  );
}

export function TermSheet({ term, onClose }: { term: Term | null; onClose: () => void }) {
  const router = useRouter();
  const { c } = useTheme();
  const lang = usePreferences((s) => s.termLanguage);
  return (
    <Sheet visible={!!term} onClose={onClose} label={term ? `Definição de ${term.name}` : 'Definição'}>
      {term ? (
        <>
          <Text variant="eyebrow" color="textMuted">
            Dicionário · {term.category}
          </Text>
          <Text variant="title">{term.name}</Text>
          <Text variant="body">{term.simple}</Text>
          <View style={[styles.example, { backgroundColor: c.surfaceMuted }]}>
            <Text variant="eyebrow" color="textMuted">
              Exemplo
            </Text>
            <Text variant="callout">{term.example}</Text>
          </View>
          <Text variant="caption" color="textMuted">
            {translationFor(term, lang).label}: {translationFor(term, lang).value}
          </Text>
          <Button
            label="Ver no dicionário"
            variant="outline"
            icon={ArrowRight}
            onPress={() => {
              onClose();
              router.push({ pathname: '/dictionary/[id]', params: { id: term.id } });
            }}
          />
        </>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  term: { textDecorationLine: 'underline', textDecorationStyle: 'dotted' },
  strong: { fontFamily: fontFamily.extrabold },
  example: { borderRadius: radius.md, padding: space.md, gap: space.xs },
});
