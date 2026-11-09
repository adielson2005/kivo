import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Check, Play } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { FeedbackPanel } from '@/components/learning/Feedback';
import { GameIntro, GameTopBar } from '@/components/learning/GameParts';
import { LevelPicker } from '@/components/learning/LevelPicker';
import { ResultView } from '@/components/learning/ResultView';
import { MascotTip, type MascotFace } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { OptionCard } from '@/components/ui/Choice';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { termById } from '@/content/dictionary';
import { memoryLevels } from '@/content/memoryLevels';
import { shuffleBlocks } from '@/domain/games/algorithm';
import { allMatched, isMatch } from '@/domain/games/memory';
import { gameLevelXp } from '@/domain/levels';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { rewards } from '@/services/rewards';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Phase = 'intro' | 'play' | 'summary';
type Message = { text: string; face: MascotFace };
const EMPTY: Record<string, unknown> = {};
const levels = memoryLevels;
const START: Message = { text: 'Escolha uma **palavra** e depois toque no **significado** dela.', face: 'happy' };

/**
 * Memória Tecnológica: ligar palavra e significado. Nada fica escondido e não há
 * tempo — o desafio é entender o vocabulário, não decorar posições.
 */
export default function MemoryGame() {
  const { level: levelParam } = useLocalSearchParams<{ level?: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const { read } = useReading();
  const completed = useProgress((s) => s.gameLevels.memory ?? EMPTY);
  const initial = Math.max(0, levels.findIndex((l) => l.id === levelParam));

  const [levelIndex, setLevelIndex] = useState(initial);
  const [phase, setPhase] = useState<Phase>('intro');
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [perTerm, setPerTerm] = useState<Record<string, number>>({});
  const [message, setMessage] = useState<Message>(START);
  const [done, setDone] = useState(false);
  const [gained, setGained] = useState(0);
  const [session, setSession] = useState({ xp: 0, levels: 0, mistakes: 0 });

  const level = levels[levelIndex];
  const last = levelIndex === levels.length - 1;
  const meanings = useMemo(() => shuffleBlocks(level.pairs, levelIndex * 11 + 4), [level, levelIndex]);
  const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const startLevel = (i: number) => {
    setLevelIndex(i);
    setSelected(null);
    setMatched([]);
    setWrong(null);
    setMistakes(0);
    setPerTerm({});
    setMessage(START);
    setDone(false);
    setPhase('intro');
  };

  const pickTerm = (id: string) => {
    if (matched.includes(id) || done) return;
    haptic.tap();
    setSelected(id);
    setWrong(null);
    const pair = level.pairs.find((p) => p.id === id)!;
    setMessage({ text: `Agora toque no significado de **${pair.term}**.`, face: 'curious' });
  };

  const pickMeaning = (meaningId: string) => {
    if (done || matched.includes(meaningId)) return;
    if (!selected) {
      setMessage({ text: 'Primeiro escolha uma **palavra** lá em cima. Depois, o significado.', face: 'curious' });
      return;
    }
    const pair = level.pairs.find((p) => p.id === selected)!;
    if (isMatch(selected, meaningId)) {
      haptic.success();
      const next = [...matched, selected];
      setMatched(next);
      setSelected(null);
      setWrong(null);
      if (allMatched(level, next)) {
        const got = rewards.gameLevelCompleted('memory', level.id, gameLevelXp(level.xp, mistakes), mistakes);
        rewards.answer(level.conceptId, mistakes === 0);
        setGained(got);
        setSession((s) => ({ xp: s.xp + got, levels: s.levels + 1, mistakes: s.mistakes + mistakes }));
        setDone(true);
        setMessage({ text: 'Todas as palavras ligadas!', face: 'joy' });
      } else {
        setMessage({ text: `Isso! **${pair.term}**: ${pair.meaning.charAt(0).toLowerCase()}${pair.meaning.slice(1)}.`, face: 'joy' });
      }
      return;
    }
    haptic.error();
    if (mistakes === 0) rewards.answer(level.conceptId, false);
    setMistakes((m) => m + 1);
    const tries = (perTerm[selected] ?? 0) + 1;
    setPerTerm({ ...perTerm, [selected]: tries });
    setWrong(meaningId);
    const simple = pair.termId ? termById(pair.termId)?.simple : undefined;
    setMessage(
      tries >= 2 && simple
        ? { text: `Dica sobre **${pair.term}**: ${simple}`, face: 'think' }
        : { text: `Não combina — tudo bem. Leia com calma: qual frase explica **${pair.term}**?`, face: 'curious' },
    );
  };

  if (phase === 'summary') {
    return (
      <Screen
        topBar={<GameTopBar title="Memória Tecnológica" onClose={exit} />}
        footer={
          <>
            <Button label="Ver as palavras no dicionário" icon={ArrowRight} onPress={() => router.replace('/dictionary')} />
            <Button label="Voltar" variant="outline" onPress={exit} />
          </>
        }>
        <ResultView
          passed
          eyebrow="Memória Tecnológica"
          title="Vocabulário em dia!"
          body="Você ligou palavras de hardware, programação, internet, segurança e IA aos seus significados."
          xp={session.xp}
          stats={[
            { label: 'fases nesta sessão', value: String(session.levels) },
            { label: 'tentativas a mais', value: String(session.mistakes) },
          ]}
        />
      </Screen>
    );
  }

  const footer =
    phase === 'intro' ? (
      <Button label="Jogar" leadingIcon={Play} onPress={() => setPhase('play')} testID="mem-start" />
    ) : done ? (
      <FeedbackPanel
        testID="mem-feedback"
        status="correct"
        title={gained > 0 ? `Todas ligadas! +${gained} XP` : 'Todas ligadas!'}
        body={level.success}
        actionLabel={last ? 'Ver resultado' : 'Próxima fase'}
        onAction={() => (last ? setPhase('summary') : startLevel(levelIndex + 1))}
      />
    ) : undefined;

  return (
    <Screen topBar={<GameTopBar title="Memória Tecnológica" onClose={exit} />} footer={footer}>
      <LevelPicker levels={levels} current={levelIndex} completed={completed} onSelect={startLevel} />

      {phase === 'intro' ? (
        <GameIntro
          game="memory"
          category="ai"
          concept={level.concept}
          title={level.title}
          story={level.story}
          tip="Toque numa palavra e depois no significado dela. Nada fica escondido e não tem tempo. Se errar, eu te dou uma dica."
        />
      ) : (
        <Animated.View key={`play-${level.id}`} entering={FadeInDown.duration(220)} style={styles.play}>
          <View style={styles.progress}>
            <View style={styles.flex}>
              <ProgressBar value={matched.length / level.pairs.length} height={6} color={c.successFill} label="Pares ligados" />
            </View>
            <Text variant="small" color="textMuted">
              {matched.length}/{level.pairs.length} ligadas
            </Text>
          </View>

          <MascotTip face={message.face} text={message.text} textStyle={read('callout')} testID="mem-message" />

          <Text variant="eyebrow" color="textMuted">
            1 · Palavras
          </Text>
          <View style={styles.terms}>
            {level.pairs.map((p) => {
              const isDone = matched.includes(p.id);
              const isSel = selected === p.id;
              return (
                <Pressable
                  key={p.id}
                  testID={`mem-term-${p.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${p.term}${isDone ? ', já ligada' : ''}`}
                  accessibilityState={{ selected: isSel, disabled: isDone }}
                  disabled={isDone}
                  onPress={() => pickTerm(p.id)}
                  style={(s) => [
                    styles.term,
                    {
                      backgroundColor: isDone ? c.successSoft : isSel ? c.text : s.pressed || isHovered(s) ? c.surfaceMuted : c.surface,
                      borderColor: isDone ? c.success : isSel ? c.text : c.borderStrong,
                    },
                  ]}>
                  {isDone ? <Check size={16} color={c.success} strokeWidth={3} /> : null}
                  <Text variant="bodyStrong" color={isDone ? 'success' : isSel ? c.bg : 'text'} style={read('bodyStrong')}>
                    {p.term}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text variant="eyebrow" color="textMuted">
            2 · Significados
          </Text>
          <View style={styles.meanings}>
            {meanings.map((m) => {
              const isDone = matched.includes(m.id);
              return (
                <OptionCard
                  key={m.id}
                  testID={`mem-meaning-${m.id}`}
                  title={m.meaning}
                  description={isDone ? `= ${m.term}` : undefined}
                  selected={false}
                  disabled={isDone || done}
                  textStyle={read('subheading')}
                  result={isDone ? 'correct' : wrong === m.id ? 'wrong' : undefined}
                  onPress={() => pickMeaning(m.id)}
                />
              );
            })}
          </View>
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  play: { gap: space.lg },
  progress: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  terms: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  term: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: space.lg,
    borderWidth: 1.5,
    borderRadius: radius.md,
  },
  meanings: { gap: space.md },
});
