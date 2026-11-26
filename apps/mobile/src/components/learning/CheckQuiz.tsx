import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { FeedbackPanel } from '@/components/learning/Feedback';
import { ListenButton } from '@/components/learning/ListenButton';
import { OptionCard } from '@/components/ui/Choice';
import { ProgressBar } from '@/components/ui/Progress';
import { Text } from '@/components/ui/Text';
import type { VideoCheck } from '@/content/videoChecks';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { useTeaching } from '@/hooks/useTeaching';
import { haptic } from '@/lib/haptics';
import { space } from '@/theme/tokens';

type Props = {
  /** As perguntas já sorteadas, com as alternativas embaralhadas. */
  checks: VideoCheck[];
  /** Ao responder a última: quantas acertou de primeira. */
  onDone: (right: number, total: number) => void;
  testID?: string;
};

/**
 * "Entendeu?": uma pergunta por vez sobre o que a aula mostrou. Errou, vê o porquê e segue —
 * o objetivo é entender, não pontuar. O título do retorno muda com a idade (domain/teaching).
 */
export function CheckQuiz({ checks, onDone, testID = 'check' }: Props) {
  const { read } = useReading();
  const teaching = useTeaching();
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const item = checks[index];
  if (!item) return null;
  const answered = chosen !== null;
  const ok = chosen === item.correct;
  const last = index === checks.length - 1;

  const pick = (id: string) => {
    if (answered) return;
    setChosen(id);
    if (id === item.correct) {
      haptic.success();
      setRight((r) => r + 1);
    } else haptic.error();
  };

  const next = () => {
    if (last) return onDone(right, checks.length);
    setIndex(index + 1);
    setChosen(null);
  };

  return (
    <Animated.View key={item.id} entering={FadeInDown.duration(240)} style={styles.root} testID={testID}>
      <ProgressBar value={(index + (answered ? 1 : 0)) / checks.length} label={`Pergunta ${index + 1} de ${checks.length}`} />
      <View style={styles.ask}>
        <Text variant="subheading" style={[styles.flex, read('subheading')]} accessibilityRole="header" testID={`${testID}-question`}>
          {item.question}
        </Text>
        <ListenButton text={spoken.check.question(item)} />
      </View>
      <View style={styles.options}>
        {item.options.map((o) => (
          <OptionCard
            key={o.id}
            testID={`${testID}-option-${o.id}`}
            title={o.text}
            selected={chosen === o.id}
            disabled={answered}
            textStyle={read('body')}
            result={answered && o.id === item.correct ? 'correct' : chosen === o.id && !ok ? 'wrong' : undefined}
            onPress={() => pick(o.id)}
          />
        ))}
      </View>
      {answered ? (
        <FeedbackPanel
          testID={`${testID}-feedback`}
          status={ok ? 'correct' : 'incorrect'}
          title={ok ? teaching.right : teaching.wrong}
          body={item.explanation}
          actionLabel={last ? 'Ver resultado' : 'Próxima pergunta'}
          onAction={next}
        />
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.lg },
  flex: { flex: 1 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  options: { gap: space.md },
});
