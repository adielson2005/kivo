import { Check, X } from 'lucide-react-native';
import { Pressable, StyleSheet, Text as RNText, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { type CodeLang, tokenize, type TokenKind } from '@/domain/highlight';
import { useLayout } from '@/hooks/useLayout';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, typography } from '@/theme/tokens';

export type LineState = 'error' | 'ok' | 'selected' | undefined;

type Props = {
  lines: string[];
  lang: CodeLang;
  /** Torna cada linha tocável (jogo Encontre o Erro). */
  onLinePress?: (index: number) => void;
  lineStates?: Record<number, LineState>;
  caption?: string;
  testID?: string;
};

const LANG_LABEL: Record<CodeLang, string> = {
  python: 'Python',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  html: 'HTML',
  css: 'CSS',
  sql: 'SQL',
  pseudo: 'Pseudocódigo',
};

/** Trecho de código com numeração de linhas e realce. Sempre escuro, em qualquer tema. */
export function CodeBlock({ lines, lang, onLinePress, lineStates = {}, caption, testID }: Props) {
  const { c } = useTheme();
  const { compact } = useLayout();
  const codeStyle = compact ? [typography.code, styles.codeCompact] : typography.code;
  const tokenColor: Record<TokenKind, string> = {
    plain: c.codeText,
    keyword: c.codeKeyword,
    string: c.codeString,
    number: c.codeNumber,
    comment: c.codeComment,
    fn: c.codeFn,
  };
  const bg = (state: LineState) =>
    state === 'error'
      ? c.codeLineError
      : state === 'ok'
        ? c.codeLineOk
        : state === 'selected'
          ? c.codeLineHighlight
          : 'transparent';

  return (
    <View testID={testID} style={[styles.wrap, { backgroundColor: c.codeBg }]}>
      <View style={styles.head}>
        <Text variant="eyebrow" color={c.codeLineNo}>
          {LANG_LABEL[lang]}
        </Text>
        {caption ? (
          <Text variant="small" color={c.codeLineNo} numberOfLines={1} style={styles.caption}>
            {caption}
          </Text>
        ) : null}
      </View>
      <View style={styles.body}>
        {lines.map((line, i) => {
          const state = lineStates[i];
          const content = (
            <>
              <RNText style={[typography.codeSmall, styles.lineNo, { color: c.codeLineNo }]}>{i + 1}</RNText>
              <RNText style={[codeStyle, styles.code]} maxFontSizeMultiplier={1.5}>
                {tokenize(line, lang).map((t, k) => (
                  <RNText key={k} style={{ color: tokenColor[t.kind] }}>
                    {t.text}
                  </RNText>
                ))}
                {line.length === 0 ? ' ' : ''}
              </RNText>
              {state === 'error' ? <X size={16} color={c.codeKeyword} strokeWidth={3} /> : null}
              {state === 'ok' ? <Check size={16} color={c.codeString} strokeWidth={3} /> : null}
            </>
          );
          return onLinePress ? (
            <Pressable
              key={i}
              testID={`code-line-${i}`}
              accessibilityRole="button"
              accessibilityLabel={`Linha ${i + 1}: ${line.trim() || 'vazia'}`}
              accessibilityState={{ selected: state === 'selected' }}
              onPress={() => onLinePress(i)}
              style={({ pressed }) => [
                styles.line,
                styles.touchLine,
                { backgroundColor: pressed && !state ? c.codeLineHighlight : bg(state) },
              ]}>
              {content}
            </Pressable>
          ) : (
            <View key={i} style={[styles.line, { backgroundColor: bg(state) }]}>
              {content}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.md, overflow: 'hidden' },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.xs,
  },
  caption: { flex: 1, textAlign: 'right' },
  body: { paddingVertical: space.sm },
  line: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, gap: space.md },
  touchLine: { minHeight: 44 },
  codeCompact: { fontSize: 12.5, lineHeight: 20 },
  lineNo: { width: 18, textAlign: 'right' },
  code: { flex: 1, paddingVertical: 1 },
});
