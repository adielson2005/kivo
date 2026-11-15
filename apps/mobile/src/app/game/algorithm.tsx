import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Eraser, Play } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { GameArt } from '@/components/art/GameArt';
import { FeedbackPanel } from '@/components/learning/Feedback';
import { MascotTip } from '@/components/mascot/Mascot';
import { LevelPicker } from '@/components/learning/LevelPicker';
import { ListenButton } from '@/components/learning/ListenButton';
import { OrderBoard } from '@/components/learning/OrderBoard';
import { ResultView } from '@/components/learning/ResultView';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Tag } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { content } from '@/content/live';
import { type CheckResult, checkAlgorithm, shuffleBlocks } from '@/domain/games/algorithm';
import { haptic } from '@/lib/haptics';
import { rewards } from '@/services/rewards';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Phase = 'intro' | 'play' | 'summary';
const EMPTY: Record<string, unknown> = {};

export default function AlgorithmGame() {
  // As fases de quando a tela abriu: o catálogo pode mudar, a partida não.
  const [algorithmLevels] = useState(() => content().levels.algorithm);
  const { level: levelParam } = useLocalSearchParams<{ level?: string }>();
  const router = useRouter();
  const { tone } = useTheme();
  const t = tone('logic');
  const completed = useProgress((s) => s.gameLevels.algorithm ?? EMPTY);
  const initial = Math.max(0, algorithmLevels.findIndex((l) => l.id === levelParam));

  const [levelIndex, setLevelIndex] = useState(initial);
  const [phase, setPhase] = useState<Phase>('intro');
  const [placed, setPlaced] = useState<string[]>([]);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [showStates, setShowStates] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [session, setSession] = useState({ xp: 0, levels: 0, mistakes: 0 });
  const [gained, setGained] = useState(0);

  const level = algorithmLevels[levelIndex];
  const blocks = useMemo(() => shuffleBlocks(level.blocks, levelIndex * 7 + 3), [level, levelIndex]);
  const slots = level.solution.length;

  const startLevel = (i: number) => {
    setLevelIndex(i);
    setPlaced([]);
    setResult(null);
    setShowStates(false);
    setAdjusting(false);
    setMistakes(0);
    setPhase('intro');
  };

  const verify = () => {
    const r = checkAlgorithm(level, placed);
    setResult(r);
    setShowStates(true);
    setAdjusting(false);
    if (r.correct) {
      haptic.success();
      const got = rewards.gameLevelCompleted('algorithm', level.id, { base: level.xp, mistakes });
      rewards.answer(level.conceptId, mistakes === 0);
      setGained(got);
      setSession((s) => ({ xp: s.xp + got, levels: s.levels + 1, mistakes: s.mistakes + mistakes }));
    } else {
      haptic.error();
      setMistakes((m) => m + 1);
      if (mistakes === 0) rewards.answer(level.conceptId, false);
    }
  };

  const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const last = levelIndex === algorithmLevels.length - 1;

  if (phase === 'summary') {
    return (
      <Screen
        topBar={<TopBar leading="close" onLeadingPress={exit} />}
        footer={
          <>
            <Button label="Jogar Encontre o Erro" icon={ArrowRight} onPress={() => router.replace('/game/bug-hunt')} />
            <Button label="Voltar" variant="outline" onPress={exit} />
          </>
        }>
        <ResultView
          passed
          eyebrow="Organize o Algoritmo"
          title="Algoritmos no lugar!"
          body="Você praticou sequência, decisões e repetições — e viu um algoritmo virar código."
          xp={session.xp}
          stats={[
            { label: 'fases nesta sessão', value: String(session.levels) },
            { label: 'tentativas a mais', value: String(session.mistakes) },
          ]}
        />
      </Screen>
    );
  }

  const footer = (() => {
    if (phase === 'intro') {
      return <Button label="Jogar" leadingIcon={Play} onPress={() => setPhase('play')} testID="algo-start" />;
    }
    if (result && showStates && !adjusting) {
      if (result.correct) {
        return (
          <FeedbackPanel
            testID="algo-feedback"
            status="correct"
            title={gained > 0 ? `Algoritmo correto! +${gained} XP` : 'Algoritmo correto!'}
            body={level.success}
            actionLabel={last ? 'Ver resultado' : 'Próxima fase'}
            onAction={() => (last ? setPhase('summary') : startLevel(levelIndex + 1))}
          />
        );
      }
      return (
        <FeedbackPanel
          testID="algo-feedback"
          status={mistakes >= 2 ? 'hint' : 'incorrect'}
          title={mistakes >= 2 ? 'Dica' : 'Quase! Revise os passos marcados'}
          body={result.issue?.message ?? 'Revise a ordem dos passos.'}
          actionLabel="Ajustar"
          onAction={() => setAdjusting(true)}
        />
      );
    }
    return (
      <View style={styles.actions}>
        <Button
          label="Limpar"
          variant="outline"
          leadingIcon={Eraser}
          block={false}
          onPress={() => {
            setPlaced([]);
            setShowStates(false);
            setResult(null);
          }}
          disabled={placed.length === 0}
          style={styles.clear}
        />
        <Button label="Verificar" onPress={verify} disabled={placed.length !== slots} style={styles.flex} testID="algo-check" />
      </View>
    );
  })();

  const howTo = `Toque nos blocos na ordem em que devem acontecer. Toque num passo já colocado para devolvê-lo.${level.blocks.some((b) => b.distractor) ? ' Atenção: um dos blocos não pertence ao algoritmo.' : ''}`;

  return (
    <Screen
      topBar={
        <TopBar
          leading="close"
          onLeadingPress={exit}
          center={
            <Text variant="subheading" numberOfLines={1}>
              Organize o Algoritmo
            </Text>
          }
        />
      }
      footer={footer}>
      <LevelPicker levels={algorithmLevels} current={levelIndex} completed={completed} onSelect={startLevel} />

      {phase === 'intro' ? (
        <Animated.View key={`intro-${level.id}`} entering={FadeInDown.duration(220)} style={styles.intro}>
          <View style={[styles.art, { backgroundColor: t.soft }]}>
            <GameArt game="algorithm" width={220} />
          </View>
          <View style={styles.head}>
            <Tag label={`Conceito: ${level.concept}`} bg={t.soft} fg={t.ink} />
            <ListenButton text={`${level.title}. ${level.story} ${howTo}`} />
          </View>
          <Text variant="title" accessibilityRole="header">
            {level.title}
          </Text>
          <Text variant="body">{level.story}</Text>
          <MascotTip face="wink" text={howTo} />
        </Animated.View>
      ) : (
        <Animated.View key={`play-${level.id}`} entering={FadeInDown.duration(220)} style={styles.play}>
          <View style={styles.head}>
            <Text variant="callout" color="textMuted" style={styles.flex}>
              {level.story}
            </Text>
            <ListenButton compact text={level.story} accessibilityLabel="Ouvir o objetivo da fase" />
          </View>
          <OrderBoard
            items={blocks}
            placed={placed}
            slots={slots}
            mono={level.lang === 'python'}
            locked={!!result && showStates && !adjusting}
            states={showStates ? result?.slots : undefined}
            onChange={(p) => {
              setPlaced(p);
              setShowStates(false);
              setResult(null);
              setAdjusting(false);
            }}
          />
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  intro: { gap: space.md },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  art: { alignItems: 'center', paddingVertical: space.lg, borderRadius: radius.lg },
  how: { borderWidth: 1, borderRadius: radius.md, padding: space.lg, gap: space.xs },
  play: { gap: space.lg },
  actions: { flexDirection: 'row', gap: space.sm },
  clear: { paddingHorizontal: space.lg },
});
