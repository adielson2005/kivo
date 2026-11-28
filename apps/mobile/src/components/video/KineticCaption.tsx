import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text as RNText, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import type { Board } from '@/content/videoLessons';
import { boardTerms, captionSentences, captionWords, spokenWords, type WordTone } from '@/domain/captions';
import { useLayout } from '@/hooks/useLayout';
import { speechClock } from '@/lib/mouth';
import { fontFamily } from '@/theme/tokens';

import { STUDIO } from './palette';

const TONE_COLOR: Record<WordTone, string> = {
  plain: STUDIO.ink,
  code: STUDIO.cyan,
  number: STUDIO.yellow,
  brand: STUDIO.orange,
  alert: STUDIO.pink,
  good: STUDIO.green,
};

type Props = {
  text: string;
  /** O quadro da cena: os termos de código dele ganham cor na legenda. */
  board?: Board;
  /** A voz está falando este texto agora: a legenda acompanha palavra por palavra. */
  live: boolean;
  /** Quantas frases já tinham tocado quando esta fala começou (speechClock().count). */
  base: number;
  rate?: number;
  testID?: string;
};

/**
 * Legenda animada: uma frase por vez, as palavras acendendo junto com a voz, a palavra da vez
 * num destaque colorido, e os termos importantes sempre na cor deles (código, números, nomes
 * de tecnologia, alertas). O texto inteiro fica disponível para leitores de tela.
 */
export function KineticCaption({ text, board, live, base, rate = 1, testID }: Props) {
  const { compact, wide } = useLayout();
  const sentences = useMemo(() => captionSentences(text), [text]);
  const terms = useMemo(() => boardTerms(board), [board]);
  const [, tick] = useState(0);

  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => tick((n) => n + 1), 70);
    return () => clearInterval(id);
  }, [live]);

  const clock = speechClock();
  const started = clock.count - base;
  const index = live ? Math.min(sentences.length - 1, Math.max(0, started - 1)) : 0;
  const sentence = sentences[index];
  const words = captionWords(sentence, terms);
  // Frase já tocando: quantas palavras foram ditas. Frase que já passou: todas.
  const said = !live ? words.length : started > index + 1 || (started === index + 1 && !clock.talking) ? words.length : started === index + 1 ? spokenWords(sentence, words.length, clock, rate) : 0;
  const size = compact ? 16 : wide ? 24 : 18;

  return (
    <View style={styles.band} accessibilityLabel={text} accessibilityLiveRegion="polite" testID={testID}>
      <Animated.View key={`${text}-${index}`} entering={FadeInUp.duration(220)}>
        <RNText style={[styles.line, { fontSize: size, lineHeight: size * 1.35 }]} accessible={false}>
          {words.map((w, i) => {
            const current = live && i === said - 1 && clock.talking;
            const color = TONE_COLOR[w.tone];
            return (
              <RNText
                key={`${i}-${w.text}`}
                testID={testID ? `${testID}-w${i}` : undefined}
                style={[
                  { color: i < said || w.tone !== 'plain' ? color : STUDIO.dim },
                  i >= said && w.tone !== 'plain' ? styles.upcoming : null,
                  current ? [styles.current, { backgroundColor: w.tone === 'plain' ? STUDIO.yellow : color }] : null,
                ]}>
                {w.text}
                {i < words.length - 1 ? ' ' : ''}
              </RNText>
            );
          })}
        </RNText>
      </Animated.View>
      {sentences.length > 1 ? (
        <View style={styles.dots} accessible={false}>
          {sentences.map((_, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: i === index ? STUDIO.yellow : STUDIO.line, width: i === index ? 14 : 6 }]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: 'rgba(6,12,34,0.82)',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: STUDIO.line,
  },
  line: { fontFamily: fontFamily.extrabold, textAlign: 'center', letterSpacing: -0.2 },
  upcoming: { opacity: 0.6 },
  current: { color: STUDIO.bgDeep, borderRadius: 6, overflow: 'hidden' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 4 },
  dot: { height: 4, borderRadius: 2 },
});
