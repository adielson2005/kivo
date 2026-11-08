import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { OnboardingFrame } from '@/components/onboarding/OnboardingFrame';
import { Chip, OptionCard } from '@/components/ui/Choice';
import { StepDots } from '@/components/ui/Progress';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { dailyMinuteOptions, goalOptions, interestOptions, knowledgeOptions } from '@/domain/profile';
import { useProfile } from '@/store/profile';
import { space } from '@/theme/tokens';

const QUESTIONS = 5;

/** Perguntas curtas, uma por vez: apelido, conhecimento, objetivo, interesses e tempo. */
export default function AboutStep() {
  const router = useRouter();
  const profile = useProfile();
  const [q, setQ] = useState(0);

  const answered = [
    true,
    !!profile.knowledge,
    !!profile.goal,
    profile.interests.length > 0,
    !!profile.dailyMinutes,
  ][q];

  const next = () => (q < QUESTIONS - 1 ? setQ(q + 1) : router.push('/onboarding/diagnosis'));
  const back = () => (q > 0 ? setQ(q - 1) : router.back());

  const content = [
    {
      eyebrow: 'Sobre você',
      title: 'Como podemos te chamar?',
      subtitle: 'Opcional. Fica só no seu aparelho neste protótipo.',
      body: (
        <TextField
          label="Apelido"
          value={profile.nickname}
          onChangeText={(t) => profile.update({ nickname: t.slice(0, 24) })}
          placeholder="Ex.: Ana"
          autoComplete="nickname"
          autoCapitalize="words"
          maxLength={24}
          returnKeyType="next"
          onSubmitEditing={next}
          testID="nickname"
        />
      ),
    },
    {
      eyebrow: 'Conhecimento atual',
      title: 'Você já programou alguma vez?',
      subtitle: 'Sem resposta errada: isso só define por onde começar.',
      body: knowledgeOptions.map((k) => (
        <OptionCard
          key={k.id}
          testID={`knowledge-${k.id}`}
          title={k.label}
          description={k.hint}
          selected={profile.knowledge === k.id}
          onPress={() => profile.update({ knowledge: k.id })}
        />
      )),
    },
    {
      eyebrow: 'Objetivo',
      title: 'O que você quer conquistar?',
      body: goalOptions.map((g) => (
        <OptionCard
          key={g.id}
          testID={`goal-${g.id}`}
          title={g.label}
          selected={profile.goal === g.id}
          onPress={() => profile.update({ goal: g.id })}
        />
      )),
    },
    {
      eyebrow: 'Interesses',
      title: 'O que mais desperta sua curiosidade?',
      subtitle: 'Escolha quantos quiser. O primeiro guia sua recomendação.',
      body: (
        <View style={styles.chips}>
          {interestOptions.map((i) => (
            <Chip
              key={i.id}
              testID={`interest-${i.id}`}
              role="checkbox"
              label={i.label}
              selected={profile.interests.includes(i.id)}
              onPress={() => profile.toggleInterest(i.id)}
            />
          ))}
        </View>
      ),
    },
    {
      eyebrow: 'Ritmo',
      title: 'Quanto tempo por dia você quer estudar?',
      subtitle: 'Constância vale mais que maratona. Dá para mudar quando quiser.',
      body: dailyMinuteOptions.map((m) => (
        <OptionCard
          key={m}
          testID={`minutes-${m}`}
          title={`${m} minutos`}
          description={m === 5 ? 'Uma microaula' : m === 10 ? 'Aula + mini-jogo' : m === 15 ? 'Aula, jogo e revisão' : 'Ritmo intenso'}
          selected={profile.dailyMinutes === m}
          onPress={() => profile.update({ dailyMinutes: m })}
        />
      )),
    },
  ][q];

  return (
    <OnboardingFrame
      step={3}
      eyebrow={content.eyebrow}
      title={content.title}
      subtitle={content.subtitle}
      cta={q === 0 && !profile.nickname ? 'Pular' : 'Continuar'}
      canContinue={answered}
      onNext={next}
      onBack={back}>
      <StepDots total={QUESTIONS} current={q} label={`Pergunta ${q + 1} de ${QUESTIONS}`} />
      {content.body}
      {q === 3 && profile.interests.length > 0 ? (
        <Text variant="caption" color="textMuted">
          {profile.interests.length} selecionado{profile.interests.length > 1 ? 's' : ''}
        </Text>
      ) : null}
    </OnboardingFrame>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
