import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Check, Lightbulb, Play } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { FeedbackPanel } from '@/components/learning/Feedback';
import { GameIntro, GameTopBar } from '@/components/learning/GameParts';
import { LevelPicker } from '@/components/learning/LevelPicker';
import { ListenButton } from '@/components/learning/ListenButton';
import { ResultView } from '@/components/learning/ResultView';
import { MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { content } from '@/content/live';
import { binaryString, placeValues, sumText, toggleBit, valueOf } from '@/domain/games/binary';
import { spoken, withXp } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { rewards } from '@/services/rewards';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { useTeaching } from '@/hooks/useTeaching';

type Phase = 'intro' | 'play' | 'summary';
type Result = 'right' | 'wrong' | null;
const EMPTY: Record<string, unknown> = {};

/**
 * Código Binário: uma fileira de lâmpadas, cada uma valendo o dobro da vizinha da direita.
 * A pessoa acende as que somam o número pedido e confere. A soma só aparece ao conferir:
 * o exercício é pensar no valor de cada posição. Sem tempo; a partir do segundo erro, dica.
 */
export default function BinaryGame() {
  // As fases de quando a tela abriu: o catálogo pode mudar, a partida não.
  const [levels] = useState(() => content().levels.binary);
  const { level: levelParam } = useLocalSearchParams<{ level?: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const { read } = useReading();
  const { hintAfter } = useTeaching();
  const completed = useProgress((s) => s.gameLevels.binary ?? EMPTY);
  const initial = Math.max(0, levels.findIndex((l) => l.id === levelParam));

  const [levelIndex, setLevelIndex] = useState(initial);
  const [phase, setPhase] = useState<Phase>('intro');
  const [targetIndex, setTargetIndex] = useState(0);
  const [on, setOn] = useState<boolean[]>(() => Array<boolean>(levels[initial].bits).fill(false));
  const [result, setResult] = useState<Result>(null);
  /** Erros no número atual (define quando mostrar a dica). */
  const [tries, setTries] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [gained, setGained] = useState(0);
  const [session, setSession] = useState({ xp: 0, levels: 0, mistakes: 0 });

  const level = levels[levelIndex];
  const target = level.targets[targetIndex];
  const places = placeValues(level.bits);
  const lastTarget = targetIndex === level.targets.length - 1;
  const lastLevel = levelIndex === levels.length - 1;
  const answered = result === 'right';
  const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const resetTarget = (bits: number) => {
    setOn(Array<boolean>(bits).fill(false));
    setResult(null);
    setTries(0);
  };

  const startLevel = (i: number) => {
    setLevelIndex(i);
    setTargetIndex(0);
    resetTarget(levels[i].bits);
    setMistakes(0);
    setGained(0);
    setPhase('intro');
  };

  const flip = (i: number) => {
    if (answered) return;
    haptic.tap();
    setResult(null);
    setOn((bits) => toggleBit(bits, i));
  };

  const confirm = () => {
    const right = valueOf(on) === target.value;
    setResult(right ? 'right' : 'wrong');
    // Só a primeira tentativa de cada número alimenta a revisão.
    if (tries === 0) rewards.answer(level.conceptId, right);
    if (!right) {
      haptic.error();
      setTries((t) => t + 1);
      setMistakes((m) => m + 1);
      return;
    }
    haptic.success();
    if (lastTarget) {
      const got = rewards.gameLevelCompleted('binary', level.id, { base: level.xp, mistakes });
      setGained(got);
      setSession((s) => ({ xp: s.xp + got, levels: s.levels + 1, mistakes: s.mistakes + mistakes }));
    }
  };

  const nextTarget = () => {
    setTargetIndex((i) => i + 1);
    resetTarget(level.bits);
  };

  if (phase === 'summary') {
    return (
      <Screen
        topBar={<GameTopBar title="Código Binário" onClose={exit} />}
        footer={
          <>
            <Button label="Ver todos os jogos" icon={ArrowRight} onPress={() => router.replace('/games')} />
            <Button label="Voltar" variant="outline" onPress={exit} />
          </>
        }>
        <ResultView
          passed
          eyebrow="Código Binário"
          title="Você fala binário!"
          body="Você formou números com bits, do 2 ao 255, sempre começando pela maior lâmpada que cabe. É assim que o computador guarda tudo."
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
      <Button label="Jogar" leadingIcon={Play} onPress={() => setPhase('play')} testID="bin-start" />
    ) : answered ? (
      <FeedbackPanel
        testID="bin-feedback"
        status="correct"
        title={lastTarget ? withXp(spoken.binary.right, gained) : spoken.binary.right}
        body={lastTarget ? `${target.explanation} ${level.success}` : target.explanation}
        actionLabel={!lastTarget ? 'Próximo número' : lastLevel ? 'Ver resultado' : 'Próxima fase'}
        onAction={() => (!lastTarget ? nextTarget() : lastLevel ? setPhase('summary') : startLevel(levelIndex + 1))}
      />
    ) : result === 'wrong' ? (
      <FeedbackPanel
        testID="bin-feedback"
        status={tries >= hintAfter ? 'hint' : 'incorrect'}
        title={tries >= hintAfter ? spoken.hint : spoken.binary.wrong}
        body={tries >= hintAfter ? target.hint : spoken.binary.wrongBody(sumText(on), target.value)}
        actionLabel="Tentar de novo"
        onAction={() => setResult(null)}
      />
    ) : (
      <Button label="Conferir" icon={Check} onPress={confirm} testID="bin-check" />
    );

  return (
    <Screen topBar={<GameTopBar title="Código Binário" onClose={exit} />} footer={footer}>
      <LevelPicker levels={levels} current={levelIndex} completed={completed} onSelect={startLevel} />

      {phase === 'intro' ? (
        <GameIntro
          game="binary"
          category="infra"
          concept={level.concept}
          title={level.title}
          story={level.story}
          tip={spoken.binary.tip}
        />
      ) : (
        <Animated.View key={`play-${level.id}-${target.id}`} entering={FadeInDown.duration(220)} style={styles.play}>
          <View style={styles.progress}>
            <View style={styles.flex}>
              <ProgressBar
                value={(targetIndex + (answered ? 1 : 0)) / level.targets.length}
                height={6}
                color={c.successFill}
                label="Números formados"
              />
            </View>
            <Text variant="small" color="textMuted">
              Número {targetIndex + 1} de {level.targets.length}
            </Text>
          </View>

          <View style={[styles.goal, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.flex}>
              <Text variant="callout" color="textMuted" style={read('callout')}>
                Forme o número
              </Text>
              <Text variant="display" accessibilityRole="header" testID="bin-target">
                {target.value}
              </Text>
            </View>
            <ListenButton text={spoken.binary.target(target.value)} />
          </View>

          <View style={styles.lamps} accessibilityLabel={`${level.bits} lâmpadas`}>
            {places.map((place, i) => {
              const lit = on[i];
              const tone = answered && lit ? c.success : lit ? c.accent : c.borderStrong;
              return (
                <Pressable
                  key={place}
                  testID={`bin-bit-${place}`}
                  accessibilityRole="switch"
                  accessibilityLabel={`Lâmpada que vale ${place}`}
                  accessibilityState={{ checked: lit, disabled: answered }}
                  disabled={answered}
                  onPress={() => flip(i)}
                  style={(s) => [styles.lamp, (s.pressed || isHovered(s)) && !answered && { opacity: 0.85 }]}>
                  <View
                    style={[
                      styles.bulb,
                      {
                        borderColor: tone,
                        backgroundColor: lit ? (answered ? c.successSoft : c.accentSoft) : c.surface,
                      },
                    ]}>
                    <Lightbulb size={level.bits > 6 ? 18 : 28} color={lit ? tone : c.textSubtle} strokeWidth={lit ? 2.4 : 1.8} />
                  </View>
                  <Text variant="bodyStrong" color={lit ? 'text' : 'textSubtle'}>
                    {lit ? '1' : '0'}
                  </Text>
                  <Text variant="small" color="textMuted" numberOfLines={1}>
                    {place}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {answered ? (
            <View style={[styles.reveal, { backgroundColor: c.successSoft }]} testID="bin-reveal">
              <Text variant="code" color="success" style={styles.bits}>
                {binaryString(on)}
              </Text>
              <Text variant="callout" style={read('callout')}>
                {sumText(on)}
              </Text>
            </View>
          ) : null}

          {!result && tries === 0 && targetIndex === 0 ? (
            <MascotTip
              face="happy"
              text="O número embaixo de cada lâmpada é quanto ela vale. Acenda as que, somadas, dão o número pedido."
              textStyle={read('callout')}
            />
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
  goal: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg, borderWidth: 1 },
  lamps: { flexDirection: 'row', justifyContent: 'center', gap: space.xs },
  lamp: { flex: 1, maxWidth: 80, alignItems: 'center', gap: 2, paddingVertical: space.xs },
  bulb: { width: '100%', aspectRatio: 1, maxWidth: 68, borderRadius: radius.full, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  bits: { fontSize: 24, lineHeight: 32, letterSpacing: 4 },
  reveal: { gap: space.xs, padding: space.lg, borderRadius: radius.md, alignItems: 'center' },
});
