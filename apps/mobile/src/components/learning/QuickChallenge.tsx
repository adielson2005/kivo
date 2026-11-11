import { ArrowRight, Check, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { RichText } from '@/components/learning/RichText';
import { MascotHead } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useContent } from '@/content/live';
import { haptic } from '@/lib/haptics';
import { rewards } from '@/services/rewards';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, size, space } from '@/theme/tokens';

/** Desafio de um minuto, respondido ali mesmo, com explicação imediata. */
export function QuickChallengeCard() {
  const { c } = useTheme();
  const index = useProgress((s) => s.quickIndex);
  const advance = useProgress((s) => s.advanceQuick);
  const { quickChallenges } = useContent();
  const q = quickChallenges[index % quickChallenges.length];
  const [chosen, setChosen] = useState<string | null>(null);
  const [xp, setXp] = useState(0);
  const answered = chosen !== null;
  const correct = chosen === q.correct;

  const choose = (id: string) => {
    if (answered) return;
    const ok = id === q.correct;
    if (ok) haptic.success();
    else haptic.error();
    setChosen(id);
    setXp(rewards.quickChallenge(q.id, q.conceptId, ok));
  };

  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]} testID="quick-challenge">
      <RichText variant="question" style={styles.question} source={q.question} />
      <View style={styles.options}>
        {q.options.map((o, i) => {
          const isChosen = chosen === o.id;
          const isAnswer = answered && o.id === q.correct;
          const state = isAnswer ? 'ok' : isChosen ? 'wrong' : 'idle';
          return (
            <Pressable
              key={o.id}
              testID={`quick-option-${o.id}`}
              accessibilityRole="button"
              accessibilityState={{ disabled: answered, selected: isChosen }}
              accessibilityLabel={`${o.text}${isAnswer ? ', resposta correta' : isChosen ? ', sua resposta, incorreta' : ''}`}
              disabled={answered}
              onPress={() => choose(o.id)}
              style={({ pressed }) => [
                styles.option,
                {
                  borderColor: state === 'ok' ? c.success : state === 'wrong' ? c.danger : c.border,
                  backgroundColor:
                    state === 'ok' ? c.successSoft : state === 'wrong' ? c.dangerSoft : pressed ? c.surfaceMuted : c.bg,
                  opacity: answered && state === 'idle' ? 0.55 : 1,
                },
              ]}>
              <View style={[styles.letter, { borderColor: c.borderStrong }]}>
                {state === 'ok' ? (
                  <Check size={14} color={c.success} strokeWidth={3} />
                ) : state === 'wrong' ? (
                  <X size={14} color={c.danger} strokeWidth={3} />
                ) : (
                  <Text variant="small" color="textMuted">
                    {String.fromCharCode(65 + i)}
                  </Text>
                )}
              </View>
              <Text variant="callout" style={styles.optionText}>
                {o.text}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {answered ? (
        <Animated.View entering={FadeIn.duration(200)} style={styles.feedback} accessibilityLiveRegion="polite">
          <View style={styles.reaction}>
            {/* O mascote reage; o texto colorido continua dizendo o resultado. */}
            <MascotHead size={36} face={correct ? 'joy' : 'curious'} />
            <Text variant="bodyStrong" color={correct ? 'success' : 'danger'} style={styles.optionText}>
              {correct ? (xp > 0 ? `Isso! +${xp} XP` : 'Isso! Você já tinha acertado este.') : 'Ainda não — e tudo bem.'}
            </Text>
          </View>
          <RichText variant="callout" color="textMuted" source={q.explanation} />
          <Button
            label="Próximo desafio"
            variant="outline"
            compact
            icon={ArrowRight}
            onPress={() => {
              setChosen(null);
              setXp(0);
              advance();
            }}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  question: { fontSize: 18, lineHeight: 25 },
  options: { gap: space.sm },
  option: {
    minHeight: size.touch,
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  letter: { width: 26, height: 26, borderRadius: radius.xs, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  optionText: { flex: 1 },
  feedback: { gap: space.sm },
  reaction: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
