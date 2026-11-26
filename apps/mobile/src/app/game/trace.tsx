import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Play } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { CodeBlock } from '@/components/learning/CodeBlock';
import { FeedbackPanel } from '@/components/learning/Feedback';
import { GameIntro, GameTopBar } from '@/components/learning/GameParts';
import { LevelPicker } from '@/components/learning/LevelPicker';
import { ListenButton } from '@/components/learning/ListenButton';
import { ResultView } from '@/components/learning/ResultView';
import { Button } from '@/components/ui/Button';
import { OptionCard } from '@/components/ui/Choice';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { content } from '@/content/live';
import { isRight } from '@/domain/games/trace';
import { sample, withShuffledOptions } from '@/lib/random';
import { spoken, withXp } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { rewards } from '@/services/rewards';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { useTeaching } from '@/hooks/useTeaching';

type Phase = 'intro' | 'play' | 'summary';
const EMPTY: Record<string, unknown> = {};

/**
 * Siga a Variável: um código curto por vez. A pessoa acompanha o valor das variáveis e escolhe
 * o que aparece na tela. Errou, tenta de novo (a partir do segundo erro, com dica). Ao acertar,
 * vê o caminho do valor, passo a passo.
 */
export default function TraceGame() {
  // As fases de quando a tela abriu: o catálogo pode mudar, a partida não.
  const [levels] = useState(() => content().levels.trace);
  const { level: levelParam } = useLocalSearchParams<{ level?: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const { read } = useReading();
  const { hintAfter } = useTeaching();
  const completed = useProgress((s) => s.gameLevels.trace ?? EMPTY);
  const initial = Math.max(0, levels.findIndex((l) => l.id === levelParam));

  /** A fase em jogo: perguntas e alternativas em ordem sorteada a cada vez (lib/random). */
  const deckOf = (i: number) => ({
    ...levels[i],
    questions: sample(`trace:${levels[i].id}`, levels[i].questions, levels[i].questions.length).map(withShuffledOptions),
  });
  const [levelIndex, setLevelIndex] = useState(initial);
  const [deck, setDeck] = useState(() => deckOf(initial));
  const [phase, setPhase] = useState<Phase>('intro');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  /** Opções já tentadas e erradas nesta pergunta (ficam marcadas e desligadas). */
  const [wrong, setWrong] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [gained, setGained] = useState(0);
  const [session, setSession] = useState({ xp: 0, levels: 0, mistakes: 0 });

  const level = deck;
  const question = level.questions[questionIndex];
  const lastQuestion = questionIndex === level.questions.length - 1;
  const lastLevel = levelIndex === levels.length - 1;
  const answered = chosen !== null && isRight(question, chosen);
  const tries = wrong.length;
  const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const resetQuestion = () => {
    setChosen(null);
    setWrong([]);
  };

  const startLevel = (i: number) => {
    setLevelIndex(i);
    setDeck(deckOf(i));
    setQuestionIndex(0);
    resetQuestion();
    setMistakes(0);
    setGained(0);
    setPhase('intro');
  };

  const pick = (id: string) => {
    if (answered || wrong.includes(id)) return;
    const right = isRight(question, id);
    setChosen(id);
    // Só a primeira tentativa de cada pergunta alimenta a revisão.
    if (tries === 0) rewards.answer(level.conceptId, right);
    if (!right) {
      haptic.error();
      setWrong((w) => [...w, id]);
      setMistakes((m) => m + 1);
      return;
    }
    haptic.success();
    if (lastQuestion) {
      const got = rewards.gameLevelCompleted('trace', level.id, { base: level.xp, mistakes });
      setGained(got);
      setSession((s) => ({ xp: s.xp + got, levels: s.levels + 1, mistakes: s.mistakes + mistakes }));
    }
  };

  const nextQuestion = () => {
    setQuestionIndex((i) => i + 1);
    resetQuestion();
  };

  if (phase === 'summary') {
    return (
      <Screen
        topBar={<GameTopBar title="Siga a Variável" onClose={exit} />}
        footer={
          <>
            <Button label="Ver todos os jogos" icon={ArrowRight} onPress={() => router.replace('/games')} />
            <Button label="Voltar" variant="outline" onPress={exit} />
          </>
        }>
        <ResultView
          passed
          eyebrow="Siga a Variável"
          title="Você lê código como quem programa!"
          body="Você acompanhou valores por atribuições, condições, laços, funções e listas, uma linha de cada vez."
          xp={session.xp}
          stats={[
            { label: 'fases nesta sessão', value: String(session.levels) },
            { label: 'tentativas a mais', value: String(session.mistakes) },
          ]}
        />
      </Screen>
    );
  }

  const showWrong = chosen !== null && !answered;
  const footer =
    phase === 'intro' ? (
      <Button label="Jogar" leadingIcon={Play} onPress={() => setPhase('play')} testID="trace-start" />
    ) : answered ? (
      <FeedbackPanel
        testID="trace-feedback"
        status="correct"
        title={lastQuestion ? withXp(spoken.trace.right, gained) : spoken.trace.right}
        body={lastQuestion ? `${question.explanation} ${level.success}` : question.explanation}
        actionLabel={!lastQuestion ? 'Próximo código' : lastLevel ? 'Ver resultado' : 'Próxima fase'}
        onAction={() => (!lastQuestion ? nextQuestion() : lastLevel ? setPhase('summary') : startLevel(levelIndex + 1))}
      />
    ) : showWrong ? (
      <FeedbackPanel
        testID="trace-feedback"
        status={tries >= hintAfter ? 'hint' : 'incorrect'}
        title={tries >= hintAfter ? spoken.hint : spoken.trace.wrong}
        body={tries >= hintAfter ? question.hint : spoken.trace.wrongBody}
        actionLabel="Tentar de novo"
        onAction={() => setChosen(null)}
      />
    ) : null;

  return (
    <Screen topBar={<GameTopBar title="Siga a Variável" onClose={exit} />} footer={footer}>
      <LevelPicker levels={levels} current={levelIndex} completed={completed} onSelect={startLevel} />

      {phase === 'intro' ? (
        <GameIntro game="trace" category="dev" concept={level.concept} title={level.title} story={level.story} tip={spoken.trace.tip} />
      ) : (
        <Animated.View key={`play-${level.id}-${question.id}`} entering={FadeInDown.duration(220)} style={styles.play}>
          <View style={styles.progress}>
            <View style={styles.flex}>
              <ProgressBar
                value={(questionIndex + (answered ? 1 : 0)) / level.questions.length}
                height={6}
                color={c.successFill}
                label="Códigos resolvidos"
              />
            </View>
            <Text variant="small" color="textMuted">
              Código {questionIndex + 1} de {level.questions.length}
            </Text>
          </View>

          <CodeBlock lang={question.code.lang} lines={question.code.lines} testID="trace-code" />

          <View style={styles.ask}>
            <Text variant="subheading" style={[styles.flex, read('subheading')]} accessibilityRole="header" testID="trace-ask">
              {question.ask}
            </Text>
            <ListenButton text={spoken.trace.question(question)} />
          </View>

          <View style={styles.options}>
            {question.options.map((o) => (
              <OptionCard
                key={o.id}
                testID={`trace-option-${o.id}`}
                title={o.text}
                selected={chosen === o.id}
                disabled={answered || wrong.includes(o.id)}
                textStyle={read('subheading')}
                result={answered && o.id === question.correct ? 'correct' : wrong.includes(o.id) ? 'wrong' : undefined}
                onPress={() => pick(o.id)}
              />
            ))}
          </View>

          {answered && question.steps.length > 0 ? (
            <View style={[styles.steps, { borderColor: c.border, backgroundColor: c.surface }]} testID="trace-steps">
              <Text variant="bodyStrong">Passo a passo</Text>
              {question.steps.map((step, i) => (
                <View key={i} style={styles.step}>
                  <View style={[styles.dot, { borderColor: i === question.steps.length - 1 ? c.success : c.borderStrong }]} />
                  <Text variant="callout" style={[styles.flex, read('callout')]}>
                    {step}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  play: { gap: space.lg },
  progress: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  ask: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  options: { gap: space.md },
  steps: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.sm },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  dot: { width: 8, height: 8, marginTop: 7, borderRadius: 4, borderWidth: 2 },
});
