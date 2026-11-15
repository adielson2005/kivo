import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Bot, Check, Play, Target } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { GameArt } from '@/components/art/GameArt';
import { CodeBlock, type LineState } from '@/components/learning/CodeBlock';
import { FeedbackPanel } from '@/components/learning/Feedback';
import { MascotTip } from '@/components/mascot/Mascot';
import { LevelPicker } from '@/components/learning/LevelPicker';
import { ListenButton } from '@/components/learning/ListenButton';
import { ResultView } from '@/components/learning/ResultView';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Tag } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { content } from '@/content/live';
import { applyFix, checkFix, checkLine } from '@/domain/games/bugHunt';
import { haptic } from '@/lib/haptics';
import { rewards } from '@/services/rewards';
import { useProgress } from '@/store/progress';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, size, space, typography } from '@/theme/tokens';

type Phase = 'intro' | 'find' | 'fix' | 'solved' | 'summary';
const EMPTY: Record<string, unknown> = {};

const BUG_TIP =
  'Leia o código, toque na linha com problema e depois escolha a melhor correção. Se errar, eu dou dicas — uma de cada vez.';

export default function BugHuntGame() {
  // As fases de quando a tela abriu: o catálogo pode mudar, a partida não.
  const [bugHuntLevels] = useState(() => content().levels['bug-hunt']);
  const { level: levelParam } = useLocalSearchParams<{ level?: string }>();
  const router = useRouter();
  const { c, tone } = useTheme();
  const t = tone('security');
  const completed = useProgress((s) => s.gameLevels['bug-hunt'] ?? EMPTY);
  const initial = Math.max(0, bugHuntLevels.findIndex((l) => l.id === levelParam));

  const [levelIndex, setLevelIndex] = useState(initial);
  const [phase, setPhase] = useState<Phase>('intro');
  const [wrongLines, setWrongLines] = useState<number[]>([]);
  const [hint, setHint] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [fixFeedback, setFixFeedback] = useState<{ correct: boolean; why: string } | null>(null);
  const [wrongFixes, setWrongFixes] = useState(0);
  const [gained, setGained] = useState(0);
  const [session, setSession] = useState({ xp: 0, levels: 0, attempts: 0 });

  const level = bugHuntLevels[levelIndex];
  const last = levelIndex === bugHuntLevels.length - 1;
  const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const startLevel = (i: number) => {
    setLevelIndex(i);
    setPhase('intro');
    setWrongLines([]);
    setHint(null);
    setChosen(null);
    setFixFeedback(null);
    setWrongFixes(0);
  };

  const tapLine = (i: number) => {
    if (phase !== 'find') return;
    const r = checkLine(level, i, wrongLines.length);
    if (r.found) {
      haptic.success();
      setHint(null);
      setPhase('fix');
    } else {
      haptic.error();
      if (wrongLines.length === 0) rewards.answer(level.conceptId, false);
      setWrongLines((w) => (w.includes(i) ? w : [...w, i]));
      setHint(r.hint ?? null);
    }
  };

  const verifyFix = () => {
    if (!chosen) return;
    const r = checkFix(level, chosen);
    setFixFeedback(r);
    if (r.correct) {
      haptic.success();
      const got = rewards.gameLevelCompleted('bug-hunt', level.id, { base: level.xp, mistakes: wrongLines.length + wrongFixes });
      rewards.answer(level.conceptId, wrongLines.length + wrongFixes === 0);
      setGained(got);
      setSession((s) => ({ xp: s.xp + got, levels: s.levels + 1, attempts: s.attempts + wrongLines.length + wrongFixes }));
      setPhase('solved');
    } else {
      haptic.error();
      setWrongFixes((n) => n + 1);
    }
  };

  if (phase === 'summary') {
    return (
      <Screen
        topBar={<TopBar leading="close" onLeadingPress={exit} />}
        footer={
          <>
            <Button label="Ver minha trilha" icon={ArrowRight} onPress={() => router.replace({ pathname: '/roadmap/[id]', params: { id: 'fundamentos' } })} />
            <Button label="Voltar" variant="outline" onPress={exit} />
          </>
        }>
        <ResultView
          passed
          eyebrow="Encontre o Erro"
          title="Bugs encontrados!"
          body="Você leu código com atenção, achou erros de sintaxe e de lógica e revisou código gerado por IA."
          xp={session.xp}
          stats={[
            { label: 'fases nesta sessão', value: String(session.levels) },
            { label: 'tentativas a mais', value: String(session.attempts) },
          ]}
        />
      </Screen>
    );
  }

  const lineStates: Record<number, LineState> = {};
  if (phase === 'find') for (const w of wrongLines) lineStates[w] = 'error';
  if (phase === 'fix') lineStates[level.bugLine] = 'selected';
  if (phase === 'solved') lineStates[level.bugLine] = 'ok';
  const lines = phase === 'solved' && chosen ? applyFix(level, chosen) : level.lines;

  const footer = (() => {
    if (phase === 'intro') return <Button label="Começar a investigar" leadingIcon={Play} onPress={() => setPhase('find')} testID="bug-start" />;
    if (phase === 'find') {
      return hint ? (
        <FeedbackPanel status="hint" title="Não é essa linha" body={hint} actionLabel="Tentar outra linha" onAction={() => setHint(null)} testID="bug-hint" />
      ) : (
        <View style={[styles.instruction, { backgroundColor: c.surfaceMuted }]}>
          <Target size={18} color={c.text} />
          <Text variant="bodyStrong">Toque na linha que tem o erro</Text>
        </View>
      );
    }
    if (phase === 'fix') {
      if (fixFeedback && !fixFeedback.correct) {
        return (
          <FeedbackPanel
            status="incorrect"
            title="Essa correção não resolve"
            body={fixFeedback.why}
            actionLabel="Escolher outra"
            onAction={() => {
              setFixFeedback(null);
              setChosen(null);
            }}
            testID="bug-fix-feedback"
          />
        );
      }
      return <Button label="Aplicar correção" onPress={verifyFix} disabled={!chosen} testID="bug-apply" />;
    }
    return (
      <FeedbackPanel
        status="correct"
        title={gained > 0 ? `Bug corrigido! +${gained} XP` : 'Bug corrigido!'}
        body={`${fixFeedback?.why ?? ''} ${level.explanation}`}
        actionLabel={last ? 'Ver resultado' : 'Próxima fase'}
        onAction={() => (last ? setPhase('summary') : startLevel(levelIndex + 1))}
        testID="bug-solved"
      />
    );
  })();

  return (
    <Screen
      topBar={
        <TopBar
          leading="close"
          onLeadingPress={exit}
          center={
            <Text variant="subheading" numberOfLines={1}>
              Encontre o Erro
            </Text>
          }
        />
      }
      footer={footer}>
      <LevelPicker levels={bugHuntLevels} current={levelIndex} completed={completed} onSelect={startLevel} />

      <Animated.View key={`${level.id}-${phase === 'intro' ? 'intro' : 'game'}`} entering={FadeInDown.duration(220)} style={styles.body}>
        {phase === 'intro' ? (
          <View style={[styles.art, { backgroundColor: t.soft }]}>
            <GameArt game="bug-hunt" width={220} />
          </View>
        ) : null}
        <View style={styles.tags}>
          <Tag label={level.kind} bg={t.soft} fg={t.ink} />
          {level.aiGenerated ? (
            <View style={[styles.aiTag, { backgroundColor: tone('ai').soft }]}>
              <Bot size={14} color={tone('ai').ink} />
              <Text variant="small" color={tone('ai').ink}>
                Gerado por IA
              </Text>
            </View>
          ) : null}
          <View style={styles.listen}>
            <ListenButton
              text={`${level.title}. O código deveria: ${level.goal}${phase === 'intro' ? ` ${BUG_TIP}` : ''}`}
            />
          </View>
        </View>
        <Text variant={phase === 'intro' ? 'title' : 'heading'} accessibilityRole="header">
          {level.title}
        </Text>
        <View style={[styles.goal, { borderColor: c.border }]}>
          <Text variant="eyebrow" color="textMuted">
            O código deveria
          </Text>
          <Text variant="bodyStrong">{level.goal}</Text>
        </View>

        {phase === 'intro' ? (
          <MascotTip
            face="curious"
            text={BUG_TIP}
          />
        ) : (
          <CodeBlock
            lang={level.lang}
            lines={lines}
            onLinePress={phase === 'find' ? tapLine : undefined}
            lineStates={lineStates}
            caption={phase === 'find' ? 'Toque numa linha' : undefined}
            testID="bug-code"
          />
        )}

        {phase === 'fix' ? (
          <View style={styles.fixes}>
            <Text variant="question">Qual correção resolve o problema da linha {level.bugLine + 1}?</Text>
            {level.fixes.map((f) => {
              const selected = chosen === f.id;
              return (
                <Pressable
                  key={f.id}
                  testID={`fix-${f.id}`}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected, disabled: !!fixFeedback }}
                  accessibilityLabel={`Correção: ${f.line.trim()}`}
                  disabled={!!fixFeedback}
                  onPress={() => {
                    haptic.tap();
                    setChosen(f.id);
                  }}
                  style={({ pressed }) => [
                    styles.fix,
                    {
                      backgroundColor: selected ? c.primarySoft : pressed ? c.surfaceMuted : c.surface,
                      borderColor: selected ? c.primary : c.border,
                    },
                  ]}>
                  <View style={[styles.radio, { borderColor: selected ? c.primary : c.borderStrong, backgroundColor: selected ? c.primary : 'transparent' }]}>
                    {selected ? <Check size={12} color={c.onPrimary} strokeWidth={3.5} /> : null}
                  </View>
                  <Text style={[typography.code, styles.flex, { color: c.text }]}>{f.line.trim()}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {phase === 'solved' ? (
          <View style={[styles.concept, { backgroundColor: c.surfaceMuted }]}>
            <Text variant="eyebrow" color="textMuted">
              Conceito praticado
            </Text>
            <Text variant="bodyStrong">{level.concept}</Text>
          </View>
        ) : null}
      </Animated.View>

      {phase === 'solved' && !last ? (
        <Button label="Escolher outra fase" variant="quiet" compact icon={ArrowRight} onPress={() => setPhase('summary')} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { gap: space.md },
  art: { alignItems: 'center', paddingVertical: space.lg, borderRadius: radius.lg },
  tags: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  listen: { marginLeft: 'auto' },
  aiTag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.sm, paddingVertical: 3, borderRadius: radius.xs },
  goal: { borderWidth: 1, borderRadius: radius.md, padding: space.md, gap: 2 },
  instruction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, minHeight: size.buttonHeight, borderRadius: radius.md },
  fixes: { gap: space.sm, marginTop: space.sm },
  fix: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: size.touch + 4, borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  concept: { borderRadius: radius.md, padding: space.md, gap: 2 },
});
