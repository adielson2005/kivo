import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Flame, Play, RotateCcw, Timer } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { CodeBlock } from '@/components/learning/CodeBlock';
import { FeedbackPanel } from '@/components/learning/Feedback';
import { GameIntro, GameTopBar } from '@/components/learning/GameParts';
import { LevelPicker } from '@/components/learning/LevelPicker';
import { ListenButton } from '@/components/learning/ListenButton';
import { ResultView } from '@/components/learning/ResultView';
import { RichText } from '@/components/learning/RichText';
import { Button } from '@/components/ui/Button';
import { OptionCard } from '@/components/ui/Choice';
import { ListGroup, SwitchRow } from '@/components/ui/List';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { content } from '@/content/live';
import { roundScore, SECONDS_PER_QUESTION } from '@/domain/games/lightning';
import { sample, withShuffledOptions } from '@/lib/random';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { rewards } from '@/services/rewards';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Phase = 'intro' | 'play' | 'result';
const EMPTY: Record<string, unknown> = {};
const TICK = 250;

/**
 * Desafio Relâmpago: 5 perguntas rápidas por rodada. O tempo é opcional e vem
 * desligado — dá para jogar no próprio ritmo. Cada resposta mostra o porquê.
 */
export default function LightningGame() {
  // As rodadas de quando a tela abriu: o catálogo pode mudar, a partida não.
  const [rounds] = useState(() => content().levels.lightning);
  const { level: levelParam } = useLocalSearchParams<{ level?: string }>();
  const router = useRouter();
  const { c, tone } = useTheme();
  const { read } = useReading();
  const t = tone('career');
  const completed = useProgress((s) => s.gameLevels.lightning ?? EMPTY);
  const initial = Math.max(0, rounds.findIndex((r) => r.id === levelParam));

  /** A rodada em jogo: perguntas e alternativas em ordem sorteada a cada vez (lib/random). */
  const deckOf = (i: number) => ({
    ...rounds[i],
    questions: sample(`lightning:${rounds[i].id}`, rounds[i].questions, rounds[i].questions.length).map(withShuffledOptions),
  });
  const [roundIndex, setRoundIndex] = useState(initial);
  const [deck, setDeck] = useState(() => deckOf(initial));
  const [phase, setPhase] = useState<Phase>('intro');
  const [timed, setTimed] = useState(false);
  const [qIndex, setQIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [timeLeft, setTimeLeft] = useState(SECONDS_PER_QUESTION);
  const [gained, setGained] = useState(0);

  const round = deck;
  const question = round.questions[qIndex];
  const expired = timed && chosen === null && timeLeft <= 0;
  const revealed = chosen !== null || expired;
  const running = phase === 'play' && timed && !revealed;
  const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));

  // Relógio só corre com o modo "com tempo" ligado e enquanto a pergunta está aberta.
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTimeLeft((v) => Math.max(0, v - TICK / 1000)), TICK);
    return () => clearInterval(id);
  }, [running]);

  const startRound = (i: number) => {
    setRoundIndex(i);
    setDeck(deckOf(i));
    setQIndex(0);
    setChosen(null);
    setResults([]);
    setTimeLeft(SECONDS_PER_QUESTION);
    setPhase('intro');
  };

  const answer = (id: string) => {
    if (revealed) return;
    setChosen(id);
    if (id === question.correct) haptic.success();
    else haptic.error();
  };

  /** Registra a resposta (ou o tempo esgotado) e segue. */
  const next = () => {
    const ok = chosen === question.correct;
    rewards.answer(question.conceptId, ok);
    const all = [...results, ok];
    setResults(all);
    setChosen(null);
    setTimeLeft(SECONDS_PER_QUESTION);
    if (qIndex < round.questions.length - 1) {
      setQIndex(qIndex + 1);
      return;
    }
    const score = roundScore(round, all);
    const got = score.passed ? rewards.gameLevelCompleted('lightning', round.id, { base: round.xp, mistakes: score.total - score.correct, total: score.total }) : 0;
    setGained(got);
    setPhase('result');
  };

  // ── Resultado da rodada ──
  if (phase === 'result') {
    const score = roundScore(round, results);
    const missed = round.questions.filter((_, i) => !results[i]);
    const hasNext = roundIndex < rounds.length - 1;
    return (
      <Screen
        topBar={<GameTopBar title="Desafio Relâmpago" onClose={exit} />}
        footer={
          <>
            {hasNext ? (
              <Button label="Próxima rodada" icon={ArrowRight} onPress={() => startRound(roundIndex + 1)} testID="lt-next-round" />
            ) : (
              <Button label="Fazer a prova final" icon={ArrowRight} onPress={() => router.replace({ pathname: '/lesson/[id]', params: { id: 'prova-fundamentos' } })} />
            )}
            <Button label="Jogar esta rodada de novo" variant="outline" leadingIcon={RotateCcw} onPress={() => startRound(roundIndex)} />
            <Button label="Sair" variant="quiet" onPress={exit} />
          </>
        }>
        <ResultView
          passed={score.passed}
          eyebrow={round.title}
          title={score.passed ? (score.correct === score.total ? 'Perfeito!' : 'Rodada vencida!') : 'Boa tentativa'}
          body={
            score.passed
              ? 'Responder rápido ajuda a fixar. E cada erro abaixo vem com a explicação.'
              : `Para vencer a rodada são ${Math.ceil(score.total * 0.6)} acertos. Leia as explicações e jogue de novo — sem pressa.`
          }
          xp={gained}
          stats={[
            { label: 'acertos', value: `${score.correct}/${score.total}` },
            { label: 'melhor sequência', value: String(score.bestStreak) },
          ]}>
          {missed.length > 0 ? (
            <View style={styles.review}>
              <Text variant="eyebrow" color="textMuted">
                Para revisar
              </Text>
              <ListGroup>
                {missed.map((q) => (
                  <View key={q.id} style={styles.reviewItem}>
                    <Text variant="bodyStrong" style={read('bodyStrong')}>
                      {q.prompt}
                    </Text>
                    <Text variant="caption" color="success">
                      Resposta: {q.options.find((o) => o.id === q.correct)?.text}
                    </Text>
                    <RichText variant="callout" color="textMuted" source={q.explanation} style={read('callout')} />
                  </View>
                ))}
              </ListGroup>
            </View>
          ) : null}
        </ResultView>
      </Screen>
    );
  }

  const streak = (() => {
    let n = 0;
    for (let i = results.length - 1; i >= 0 && results[i]; i--) n++;
    return n;
  })();

  const footer =
    phase === 'intro' ? (
      <Button
        label="Começar rodada"
        leadingIcon={Play}
        onPress={() => {
          setTimeLeft(SECONDS_PER_QUESTION);
          setPhase('play');
        }}
        testID="lt-start"
      />
    ) : revealed ? (
      <FeedbackPanel
        testID="lt-feedback"
        status={chosen === question.correct ? 'correct' : expired ? 'hint' : 'incorrect'}
        title={chosen === question.correct ? spoken.lightning.right : expired ? spoken.lightning.timeUp : spoken.lightning.wrong}
        body={
          chosen === question.correct
            ? question.explanation
            : spoken.lightning.answerWas(question)
        }
        actionLabel={qIndex < round.questions.length - 1 ? 'Próxima pergunta' : 'Ver resultado'}
        onAction={next}
      />
    ) : undefined;

  return (
    <Screen topBar={<GameTopBar title="Desafio Relâmpago" onClose={exit} />} footer={footer}>
      <LevelPicker levels={rounds} current={roundIndex} completed={completed} onSelect={startRound} />

      {phase === 'intro' ? (
        <>
          <GameIntro
            game="lightning"
            category="career"
            concept={round.concept}
            title={round.title}
            story={round.story}
            tip={spoken.lightning.tip}
          />
          <ListGroup inset={false}>
            <SwitchRow
              title="Jogar com tempo"
              subtitle={`${SECONDS_PER_QUESTION} segundos por pergunta. Desligado, você joga no seu ritmo.`}
              value={timed}
              onChange={setTimed}
              testID="lt-timed"
            />
          </ListGroup>
        </>
      ) : (
        <Animated.View key={`q-${round.id}-${qIndex}`} entering={FadeInDown.duration(200)} style={styles.play}>
          <View style={styles.status}>
            <Text variant="eyebrow" color="textMuted" style={styles.flex}>
              Pergunta {qIndex + 1} de {round.questions.length}
            </Text>
            {streak >= 2 ? (
              <View style={[styles.streak, { backgroundColor: c.accentSoft }]} accessibilityLabel={`${streak} acertos seguidos`} accessible>
                <Flame size={14} color={c.accent} fill={c.accent} />
                <Text variant="small">{streak} seguidas</Text>
              </View>
            ) : null}
            <ListenButton text={spoken.lightning.question(question)} />
          </View>

          {timed ? (
            <View style={styles.timer} accessibilityLabel={`${Math.ceil(timeLeft)} segundos restantes`} accessible>
              <Timer size={16} color={timeLeft <= 5 ? c.danger : c.textMuted} />
              <View style={styles.flex}>
                <ProgressBar value={timeLeft / SECONDS_PER_QUESTION} height={6} color={timeLeft <= 5 ? c.danger : t.fg} label="Tempo restante" />
              </View>
              <Text variant="small" color={timeLeft <= 5 ? 'danger' : 'textMuted'}>
                {Math.ceil(timeLeft)}s
              </Text>
            </View>
          ) : null}

          <Text variant="question" accessibilityRole="header" style={read('question')}>
            {question.prompt}
          </Text>
          {question.code ? <CodeBlock lang={question.code.lang} lines={question.code.lines} /> : null}
          <View style={styles.options}>
            {question.options.map((o) => (
              <OptionCard
                key={o.id}
                testID={`lt-option-${o.id}`}
                title={o.text}
                selected={chosen === o.id}
                disabled={revealed}
                textStyle={read('subheading')}
                result={revealed ? (o.id === question.correct ? 'correct' : chosen === o.id ? 'wrong' : undefined) : undefined}
                onPress={() => answer(o.id)}
              />
            ))}
          </View>
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  play: { gap: space.lg },
  status: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.sm, paddingVertical: 3, borderRadius: radius.full },
  timer: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  options: { gap: space.md },
  review: { gap: space.sm },
  reviewItem: { padding: space.lg, gap: space.xs },
});
