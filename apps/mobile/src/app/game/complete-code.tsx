import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Eraser, Play } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { FeedbackPanel } from '@/components/learning/Feedback';
import { GameIntro, GameTopBar } from '@/components/learning/GameParts';
import { LevelPicker } from '@/components/learning/LevelPicker';
import { ResultView } from '@/components/learning/ResultView';
import { MascotTip } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { content } from '@/content/live';
import { shuffleBlocks } from '@/domain/games/algorithm';
import { type BlankCheck, checkBlanks, nextEmpty, splitLine } from '@/domain/games/completeCode';
import { tokenize, type TokenKind } from '@/domain/highlight';
import { spoken, withXp } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { rewards } from '@/services/rewards';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, typography } from '@/theme/tokens';
import { useTeaching } from '@/hooks/useTeaching';

type Phase = 'intro' | 'play' | 'summary';
const EMPTY: Record<string, unknown> = {};

/**
 * Complete o Código: toque numa lacuna e depois na peça certa.
 * Sem digitar (funciona com uma mão e leitor de tela) e sem tempo.
 */
export default function CompleteCodeGame() {
  // As fases de quando a tela abriu: o catálogo pode mudar, a partida não.
  const [levels] = useState(() => content().levels['complete-code']);
  const emptyFor = (i: number) => levels[i].answers.map(() => null as string | null);
  const { level: levelParam } = useLocalSearchParams<{ level?: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const { read } = useReading();
  const { hintAfter } = useTeaching();
  const completed = useProgress((s) => s.gameLevels['complete-code'] ?? EMPTY);
  const initial = Math.max(0, levels.findIndex((l) => l.id === levelParam));

  const [levelIndex, setLevelIndex] = useState(initial);
  const [phase, setPhase] = useState<Phase>('intro');
  const [filled, setFilled] = useState<(string | null)[]>(() => emptyFor(initial));
  const [active, setActive] = useState(0);
  const [result, setResult] = useState<BlankCheck | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [gained, setGained] = useState(0);
  const [session, setSession] = useState({ xp: 0, levels: 0, mistakes: 0 });

  const level = levels[levelIndex];
  const last = levelIndex === levels.length - 1;
  const bank = useMemo(() => shuffleBlocks(level.bank.map((id) => ({ id })), levelIndex * 5 + 2).map((b) => b.id), [level, levelIndex]);
  const locked = !!result;
  const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const tokenColor: Record<TokenKind, string> = {
    plain: c.codeText,
    keyword: c.codeKeyword,
    string: c.codeString,
    number: c.codeNumber,
    comment: c.codeComment,
    fn: c.codeFn,
  };

  const startLevel = (i: number) => {
    setLevelIndex(i);
    setFilled(emptyFor(i));
    setActive(0);
    setResult(null);
    setMistakes(0);
    setPhase('intro');
  };

  const place = (piece: string) => {
    if (locked || active < 0) return;
    haptic.tap();
    const next = [...filled];
    next[active] = piece;
    setFilled(next);
    const empty = nextEmpty(next, active);
    setActive(empty === -1 ? active : empty);
  };

  const tapBlank = (i: number) => {
    if (locked) return;
    haptic.tap();
    if (filled[i] !== null) {
      const next = [...filled];
      next[i] = null;
      setFilled(next);
    }
    setActive(i);
  };

  const verify = () => {
    const r = checkBlanks(level, filled);
    setResult(r);
    if (r.correct) {
      haptic.success();
      const got = rewards.gameLevelCompleted('complete-code', level.id, { base: level.xp, mistakes });
      rewards.answer(level.conceptId, mistakes === 0);
      setGained(got);
      setSession((s) => ({ xp: s.xp + got, levels: s.levels + 1, mistakes: s.mistakes + mistakes }));
    } else {
      haptic.error();
      if (mistakes === 0) rewards.answer(level.conceptId, false);
      setMistakes((m) => m + 1);
    }
  };

  /** Ajustar: só as lacunas erradas são esvaziadas; as certas ficam. */
  const adjust = () => {
    if (!result) return;
    setFilled(filled.map((v, i) => (result.wrong.includes(i) ? null : v)));
    setActive(result.wrong[0] ?? 0);
    setResult(null);
  };

  if (phase === 'summary') {
    return (
      <Screen
        topBar={<GameTopBar title="Complete o Código" onClose={exit} />}
        footer={
          <>
            <Button label="Jogar Desafio Relâmpago" icon={ArrowRight} onPress={() => router.replace('/game/lightning')} />
            <Button label="Voltar" variant="outline" onPress={exit} />
          </>
        }>
        <ResultView
          passed
          eyebrow="Complete o Código"
          title="Programas completos!"
          body="Você usou variáveis, condições, laços e funções em código Python de verdade."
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
    if (phase === 'intro') return <Button label="Jogar" leadingIcon={Play} onPress={() => setPhase('play')} testID="cc-start" />;
    if (result?.correct) {
      return (
        <FeedbackPanel
          testID="cc-feedback"
          status="correct"
          title={withXp(spoken.completeCode.right, gained)}
          body={level.success}
          actionLabel={last ? 'Ver resultado' : 'Próxima fase'}
          onAction={() => (last ? setPhase('summary') : startLevel(levelIndex + 1))}
        />
      );
    }
    if (result) {
      return (
        <FeedbackPanel
          testID="cc-feedback"
          status={mistakes >= hintAfter ? 'hint' : 'incorrect'}
          title={mistakes >= hintAfter ? spoken.hint : spoken.completeCode.almost}
          body={mistakes >= hintAfter ? level.hint : spoken.completeCode.almostBody}
          actionLabel="Ajustar"
          onAction={adjust}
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
          disabled={filled.every((f) => f === null)}
          onPress={() => {
            setFilled(emptyFor(levelIndex));
            setActive(0);
          }}
        />
        <Button label="Verificar" onPress={verify} disabled={filled.some((f) => f === null)} style={styles.flex} testID="cc-check" />
      </View>
    );
  })();

  return (
    <Screen topBar={<GameTopBar title="Complete o Código" onClose={exit} />} footer={footer}>
      <LevelPicker levels={levels} current={levelIndex} completed={completed} onSelect={startLevel} />

      {phase === 'intro' ? (
        <GameIntro
          game="complete-code"
          category="dev"
          concept={level.concept}
          title={level.title}
          story={level.story}
          tip={spoken.completeCode.tip}
        />
      ) : (
        <Animated.View key={`play-${level.id}`} entering={FadeInDown.duration(220)} style={styles.play}>
          <Text variant="callout" color="textMuted" style={read('callout')}>
            {level.story}
          </Text>

          {/* Código com lacunas: sempre escuro, como no CodeBlock */}
          <View style={[styles.code, { backgroundColor: c.codeBg }]} accessibilityLabel="Código com lacunas">
            {level.lines.map((line, li) => (
              <View key={li} style={styles.codeLine}>
                <RNText style={[typography.code, styles.lineNo, { color: c.codeLineNo }]}>{li + 1}</RNText>
                <View style={styles.lineBody}>
                  {splitLine(line).map((part, pi) => {
                    if ('text' in part) {
                      return (
                        <RNText key={pi} style={[typography.code, { color: c.codeText }]}>
                          {tokenize(part.text, level.lang).map((tk, ti) => (
                            <RNText key={ti} style={{ color: tokenColor[tk.kind] }}>
                              {tk.text}
                            </RNText>
                          ))}
                        </RNText>
                      );
                    }
                    const i = part.blank;
                    const value = filled[i];
                    const state = result ? (result.wrong.includes(i) ? 'wrong' : 'ok') : undefined;
                    const isActive = !locked && active === i;
                    return (
                      <Pressable
                        key={pi}
                        testID={`cc-blank-${i}`}
                        accessibilityRole="button"
                        accessibilityLabel={`Lacuna ${i + 1}${value ? `: ${value}. Toque para tirar.` : ', vazia'}${state === 'wrong' ? ', errada' : state === 'ok' ? ', certa' : ''}`}
                        accessibilityState={{ selected: isActive }}
                        onPress={() => tapBlank(i)}
                        style={[
                          styles.blank,
                          {
                            borderColor: state === 'ok' ? c.successFill : state === 'wrong' ? c.danger : isActive ? c.accent : c.codeLineNo,
                            borderStyle: value || state ? 'solid' : 'dashed',
                            backgroundColor:
                              state === 'ok' ? c.codeLineOk : state === 'wrong' ? c.codeLineError : isActive ? 'rgba(255,122,47,0.16)' : 'transparent',
                          },
                        ]}>
                        <RNText style={[typography.code, { color: value ? c.codeText : c.codeLineNo }]}>{value ?? '   '}</RNText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>

          <Text variant="eyebrow" color="textMuted">
            Peças
          </Text>
          <View style={styles.bank} accessibilityLabel="Peças disponíveis">
            {bank.map((piece) => {
              const used = filled.includes(piece);
              return (
                <Pressable
                  key={piece}
                  testID={`cc-piece-${piece}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Peça ${piece}${used ? ', já usada' : ''}`}
                  accessibilityState={{ disabled: used || locked }}
                  disabled={used || locked}
                  onPress={() => place(piece)}
                  style={(s) => [
                    styles.piece,
                    {
                      borderColor: c.borderStrong,
                      backgroundColor: s.pressed || isHovered(s) ? c.surfaceMuted : c.surface,
                      opacity: used ? 0.35 : 1,
                    },
                  ]}>
                  <RNText style={[typography.code, { color: c.text }, read('code')]}>{piece}</RNText>
                </Pressable>
              );
            })}
          </View>
          {mistakes >= 1 && !result ? <MascotTip face="think" text={level.hint} textStyle={read('callout')} /> : null}
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  play: { gap: space.lg },
  actions: { flexDirection: 'row', gap: space.sm },
  code: { borderRadius: radius.lg, paddingVertical: space.md, paddingHorizontal: space.md, gap: space.xs },
  codeLine: { flexDirection: 'row', alignItems: 'center', minHeight: 40, gap: space.md },
  lineNo: { width: 18, textAlign: 'right', opacity: 0.8 },
  lineBody: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', rowGap: 4 },
  blank: {
    minWidth: 64,
    minHeight: 36,
    borderWidth: 2,
    borderRadius: radius.sm,
    paddingHorizontal: space.sm,
    marginHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bank: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  piece: { minHeight: 48, minWidth: 64, paddingHorizontal: space.lg, borderWidth: 1.5, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
