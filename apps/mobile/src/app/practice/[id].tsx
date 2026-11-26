import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, RotateCcw } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CheckQuiz } from '@/components/learning/CheckQuiz';
import { MascotSay } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { checksOf } from '@/content/videoChecks';
import { subjectById, videosOf } from '@/content/videoLessons';
import { useTeaching } from '@/hooks/useTeaching';
import { sample, withShuffledOptions } from '@/lib/random';
import { space } from '@/theme/tokens';

/**
 * Prática de uma matéria: perguntas sorteadas de todas as videoaulas dela, com as alternativas
 * embaralhadas. Cada vez que a pessoa escolhe praticar, sai um conjunto diferente (lib/random);
 * quantas perguntas, depende da idade (domain/teaching).
 */
export default function PracticeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const teaching = useTeaching();
  const subject = subjectById(id ?? '');
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<{ right: number; total: number } | null>(null);
  const pool = useMemo(() => (subject ? videosOf(subject.id).flatMap((v) => checksOf(v.id)) : []), [subject]);
  const checks = useMemo(
    () => (subject ? sample(`practice:${subject.id}`, pool, teaching.practiceSize).map(withShuffledOptions) : []),
    // Um sorteio novo a cada rodada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [round, subject, pool, teaching.practiceSize],
  );

  if (!subject || !pool.length) {
    return (
      <Screen topBar={<TopBar title="Praticar" fallbackHref="/learn" />}>
        <Text variant="body">Esta matéria ainda não tem perguntas para praticar.</Text>
      </Screen>
    );
  }

  const again = () => {
    setResult(null);
    setRound((r) => r + 1);
  };

  return (
    <Screen topBar={<TopBar title={`Praticar ${subject.name}`} fallbackHref={{ pathname: '/subject/[id]', params: { id: subject.id } }} />} gap={space.xl}>
      {result ? (
        <View style={styles.result} testID="practice-result">
          <MascotSay
            pose={result.right === result.total ? 'celebrate' : 'thumbsUp'}
            text={
              result.right === result.total
                ? `Gabaritou! ${result.right} de ${result.total}.`
                : `Você acertou ${result.right} de ${result.total}. As perguntas que errou voltam em outra rodada.`
            }
          />
          <Button label="Praticar de novo" icon={RotateCcw} onPress={again} testID="practice-again" />
          <Button
            label={`Voltar para ${subject.name}`}
            variant="outline"
            icon={ArrowRight}
            onPress={() => router.replace({ pathname: '/subject/[id]', params: { id: subject.id } })}
          />
        </View>
      ) : (
        <>
          <Text variant="callout" color="textMuted">
            {checks.length} perguntas sorteadas das aulas de {subject.name}. A cada vez, outras perguntas e outra ordem.
          </Text>
          <CheckQuiz key={round} checks={checks} testID="practice" onDone={(right, total) => setResult({ right, total })} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  result: { gap: space.lg },
});
