import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CodeBlock } from '@/components/learning/CodeBlock';
import { ListenButton } from '@/components/learning/ListenButton';
import { OnboardingFrame } from '@/components/onboarding/OnboardingFrame';
import { OptionCard } from '@/components/ui/Choice';
import { StepDots } from '@/components/ui/Progress';
import { Text } from '@/components/ui/Text';
import { diagnosisQuestions as questions } from '@/content/diagnosis';
import { spoken } from '@/domain/spoken';
import { useProfile } from '@/store/profile';
import { space } from '@/theme/tokens';


/** Diagnóstico opcional: ajusta o ponto de partida. Sem nota, sem pressão. */
export default function DiagnosisStep() {
  const router = useRouter();
  const update = useProfile((s) => s.update);
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const finish = (score: number | null) => {
    update({ diagnosisScore: score });
    router.push('/onboarding/plan');
  };

  if (!started) {
    return (
      <OnboardingFrame
        step={4}
        eyebrow="Diagnóstico rápido"
        title="Quer ajustar seu ponto de partida?"
        subtitle="São 3 perguntas. Se você já sabe o básico, pulamos o que você domina. Se não souber, tudo bem — é para isso que estamos aqui."
        cta="Fazer o diagnóstico"
        onNext={() => setStarted(true)}
        secondary={{ label: 'Pular e começar do início', onPress: () => finish(null) }}>
        <Text variant="callout" color="textMuted">
          Não existe resultado ruim: o diagnóstico só muda a ordem das recomendações.
        </Text>
      </OnboardingFrame>
    );
  }

  const q = questions[i];
  const selected = answers[i];
  const next = () => {
    if (i < questions.length - 1) return setI(i + 1);
    const score = questions.filter((qq, k) => answers[k] === qq.correct).length;
    finish(score);
  };

  return (
    <OnboardingFrame
      step={4}
      eyebrow={`Pergunta ${i + 1} de ${questions.length}`}
      title={q.question}
      cta={i < questions.length - 1 ? 'Próxima' : 'Ver meu plano'}
      canContinue={!!selected}
      onNext={next}
      onBack={() => (i > 0 ? setI(i - 1) : setStarted(false))}>
      <View style={styles.row}>
        <StepDots total={questions.length} current={i} label={`Pergunta ${i + 1} de ${questions.length}`} />
        <ListenButton
          key={i}
          text={spoken.diagnosis(q)}
          testID="diag-listen"
        />
      </View>
      {q.code ? <CodeBlock lang={q.code.lang} lines={q.code.lines} /> : null}
      <View style={styles.options}>
        {q.options.map((o) => (
          <OptionCard
            key={o.id}
            testID={`diag-${i}-${o.id}`}
            title={o.text}
            selected={selected === o.id}
            onPress={() => setAnswers((prev) => Object.assign([...prev], { [i]: o.id }))}
          />
        ))}
      </View>
    </OnboardingFrame>
  );
}

const styles = StyleSheet.create({
  options: { gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
});
