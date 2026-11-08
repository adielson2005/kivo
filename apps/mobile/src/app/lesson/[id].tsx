import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Bookmark, Check, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Scene } from '@/components/art/Scenes';
import { CodeBlock } from '@/components/learning/CodeBlock';
import { FeedbackPanel } from '@/components/learning/Feedback';
import { OrderBoard } from '@/components/learning/OrderBoard';
import { ResultView } from '@/components/learning/ResultView';
import { RichText } from '@/components/learning/RichText';
import { Button } from '@/components/ui/Button';
import { OptionCard } from '@/components/ui/Choice';
import { IconButton } from '@/components/ui/IconButton';
import { ListGroup, ListRow } from '@/components/ui/List';
import { ProgressBar } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { concepts } from '@/content/concepts';
import { gradedSteps, type LessonStep, lessonById } from '@/content/lessons';
import { haptic } from '@/lib/haptics';
import { rewards } from '@/services/rewards';
import { useIsSaved, useLibrary } from '@/store/library';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Answer = { correct: boolean; conceptId: string };
type Selection = string | boolean | string[] | null;

const isGraded = (s: LessonStep) => s.kind === 'choice' || s.kind === 'truefalse' || s.kind === 'order';

function evaluate(step: LessonStep, sel: Selection): boolean {
  if (step.kind === 'choice') return sel === step.correct;
  if (step.kind === 'truefalse') return sel === step.answer;
  if (step.kind === 'order') return Array.isArray(sel) && sel.join() === step.solution.join();
  return true;
}

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const lesson = lessonById(id);
  const saved = useIsSaved('lesson', id);
  const toggle = useLibrary((s) => s.toggle);

  const [index, setIndex] = useState(0);
  const [selection, setSelection] = useState<Selection>(null);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [showTechnical, setShowTechnical] = useState(false);
  const [finished, setFinished] = useState<{ xp: number; passed: boolean } | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);

  if (!lesson) {
    return (
      <Screen topBar={<TopBar leading="close" />}>
        <Text variant="heading">Aula não encontrada</Text>
        <Button label="Voltar ao início" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const step = lesson.steps[index];
  const total = lesson.steps.length;
  const graded = gradedSteps(lesson);
  const correctCount = Object.values(answers).filter((a) => a.correct).length;

  const goNext = () => {
    setSelection(null);
    setChecked(false);
    setShowTechnical(false);
    if (index < total - 1) setIndex(index + 1);
  };

  const check = () => {
    const ok = evaluate(step, selection);
    setChecked(true);
    if (ok) haptic.success();
    else haptic.error();
    // Só a primeira tentativa conta para a avaliação; todas alimentam a revisão.
    if (isGraded(step) && 'conceptId' in step) {
      rewards.answer(step.conceptId, ok);
      if (!answers[index]) setAnswers({ ...answers, [index]: { correct: ok, conceptId: step.conceptId } });
    }
  };

  const finish = () => {
    const ratio = graded.length ? correctCount / graded.length : 1;
    const passed = lesson.kind !== 'assessment' || ratio >= (lesson.passRatio ?? 0.7);
    const xp = passed ? rewards.lessonCompleted(lesson.id) : 0;
    setFinished({ xp, passed });
  };

  const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const requestExit = () => (index > 0 && !finished ? setConfirmExit(true) : exit());

  // ── Resultado ──
  if (finished) {
    const wrong = Object.values(answers).filter((a) => !a.correct);
    const reviewIds = [...new Set(wrong.map((w) => w.conceptId))];
    const assessment = lesson.kind === 'assessment';
    return (
      <Screen
        topBar={<TopBar leading="close" onLeadingPress={exit} />}
        footer={
          <>
            {finished.passed && lesson.next ? (
              <Button label={lesson.next.label} icon={ArrowRight} onPress={() => router.replace(lesson.next!.href)} testID="lesson-next" />
            ) : null}
            {!finished.passed ? (
              <Button
                label="Refazer a avaliação"
                leadingIcon={RotateCcw}
                onPress={() => {
                  setAnswers({});
                  setIndex(0);
                  setFinished(null);
                }}
              />
            ) : null}
            <Button label="Voltar ao início" variant={finished.passed && lesson.next ? 'quiet' : 'outline'} onPress={() => router.replace('/')} />
          </>
        }>
        <ResultView
          passed={finished.passed}
          eyebrow={assessment ? 'Resultado da avaliação' : 'Aula concluída'}
          title={finished.passed ? (assessment ? 'Aprovado!' : 'Mandou bem!') : 'Quase lá'}
          body={
            finished.passed
              ? `Você concluiu “${lesson.title}”.`
              : `Você acertou ${correctCount} de ${graded.length}. Para concluir, são ${Math.ceil((lesson.passRatio ?? 0.7) * graded.length)}. Revise os pontos abaixo e tente de novo — sem pressa.`
          }
          xp={finished.xp}
          stats={[
            { label: 'acertos de primeira', value: `${correctCount}/${graded.length}` },
            { label: 'minutos', value: String(lesson.minutes) },
          ]}>
          {reviewIds.length > 0 ? (
            <View style={styles.review}>
              <Text variant="eyebrow" color="textMuted">
                Vale revisar
              </Text>
              <ListGroup>
                {reviewIds.map((cid) => (
                  <ListRow key={cid} title={concepts[cid]?.name ?? cid} subtitle="Aparece na Revisão inteligente da aba Aprender" dense />
                ))}
              </ListGroup>
            </View>
          ) : null}
        </ResultView>
      </Screen>
    );
  }

  // ── Rodapé por tipo de etapa ──
  const ok = checked && evaluate(step, selection);
  const footer = (() => {
    if (isGraded(step)) {
      if (!checked) {
        const ready =
          step.kind === 'order' ? Array.isArray(selection) && selection.length === step.solution.length : selection !== null;
        return <Button label="Verificar" onPress={check} disabled={!ready} testID="lesson-check" />;
      }
      const s = step as Extract<LessonStep, { kind: 'choice' | 'truefalse' | 'order' }>;
      const optionFeedback = s.kind === 'choice' && !ok ? s.options.find((o) => o.id === selection)?.feedback : undefined;
      return (
        <FeedbackPanel
          testID="lesson-feedback"
          status={ok ? 'correct' : 'incorrect'}
          title={ok ? 'Isso mesmo!' : 'Ainda não'}
          body={optionFeedback ?? s.explanation}
          actionLabel="Continuar"
          onAction={goNext}
          secondary={
            ok
              ? undefined
              : {
                  label: 'Tentar de novo',
                  onPress: () => {
                    setChecked(false);
                    if (s.kind === 'order') setSelection([]);
                  },
                }
          }
        />
      );
    }
    if (step.kind === 'summary') return <Button label="Concluir" icon={Check} onPress={finish} testID="lesson-finish" />;
    return (
      <Button label={step.kind === 'intro' ? 'Começar' : 'Continuar'} icon={ArrowRight} onPress={goNext} testID="lesson-continue" />
    );
  })();

  return (
    <Screen
      topBar={
        <TopBar
          leading="close"
          onLeadingPress={requestExit}
          center={<ProgressBar value={(index + 1) / total} height={8} color={c.accent} label={`Etapa ${index + 1} de ${total}`} />}
          right={
            <IconButton
              icon={Bookmark}
              label={saved ? 'Remover aula dos favoritos' : 'Favoritar aula'}
              active={saved}
              onPress={() => {
                toggle('lesson', lesson.id);
                rewards.librarySaved();
              }}
            />
          }
        />
      }
      footer={footer}>
      <Animated.View key={index} entering={FadeInDown.duration(240)} style={styles.step} testID={`lesson-step-${step.kind}`}>
        {step.kind === 'intro' ? (
          <>
            {step.art ? (
              <View style={styles.art}>
                <Scene id={step.art} width={280} />
              </View>
            ) : null}
            <Text variant="eyebrow" color="textMuted">
              {lesson.kind === 'assessment' ? 'Avaliação' : 'Microaula'} · {lesson.minutes} min · {lesson.level}
            </Text>
            <Text variant="display" accessibilityRole="header">
              {lesson.title}
            </Text>
            <View style={[styles.objective, { backgroundColor: c.surfaceMuted }]}>
              <Text variant="eyebrow" color="textMuted">
                Objetivo
              </Text>
              <Text variant="bodyStrong">{step.objective}</Text>
            </View>
            <View style={styles.outline}>
              {step.outline.map((o, i) => (
                <View key={o} style={styles.outlineItem}>
                  <Text variant="eyebrow" color="accent">
                    {String(i + 1).padStart(2, '0')}
                  </Text>
                  <Text variant="callout">{o}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        {step.kind === 'explain' ? (
          <>
            <Text variant="eyebrow" color="textMuted">
              {step.eyebrow}
            </Text>
            <Text variant="title" accessibilityRole="header">
              {step.title}
            </Text>
            {step.art ? (
              <View style={styles.art}>
                <Scene id={step.art} width={260} />
              </View>
            ) : null}
            <RichText source={step.body} variant="body" style={styles.reading} />
            {step.technical ? (
              <View style={styles.technical}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: showTechnical }}
                  onPress={() => setShowTechnical(!showTechnical)}
                  style={[styles.techToggle, { borderColor: c.border }]}>
                  <Text variant="caption" color="primary">
                    {showTechnical ? 'Ocultar explicação técnica' : 'Ver explicação técnica'}
                  </Text>
                  {showTechnical ? <ChevronUp size={16} color={c.primary} /> : <ChevronDown size={16} color={c.primary} />}
                </Pressable>
                {showTechnical ? (
                  <Animated.View entering={FadeIn.duration(180)} style={[styles.techBody, { borderLeftColor: c.primary }]}>
                    <RichText source={step.technical} variant="callout" color="textMuted" />
                  </Animated.View>
                ) : null}
              </View>
            ) : null}
          </>
        ) : null}

        {step.kind === 'steps' ? (
          <>
            <Text variant="eyebrow" color="textMuted">
              {step.eyebrow}
            </Text>
            <Text variant="title" accessibilityRole="header">
              {step.title}
            </Text>
            <View style={styles.sequence}>
              {step.steps.map((s, i) => (
                <Animated.View key={s} entering={FadeInDown.delay(80 * i).duration(220)} style={styles.seqItem}>
                  <View style={[styles.seqNum, { backgroundColor: i === step.steps.length - 1 ? c.accent : c.text }]}>
                    <Text variant="small" color={i === step.steps.length - 1 ? c.onAccent : c.bg}>
                      {i + 1}
                    </Text>
                  </View>
                  {i < step.steps.length - 1 ? <View style={[styles.seqLine, { backgroundColor: c.borderStrong }]} /> : null}
                  <Text variant="bodyStrong" style={styles.flex}>
                    {s}
                  </Text>
                </Animated.View>
              ))}
            </View>
            <Text variant="callout" color="textMuted">
              {step.caption}
            </Text>
          </>
        ) : null}

        {step.kind === 'code' ? (
          <>
            <Text variant="eyebrow" color="textMuted">
              {step.eyebrow}
            </Text>
            <Text variant="title" accessibilityRole="header">
              {step.title}
            </Text>
            <RichText source={step.body} variant="body" style={styles.reading} />
            <CodeBlock lang={step.lang} lines={step.lines} />
          </>
        ) : null}

        {step.kind === 'choice' ? (
          <>
            <Text variant="eyebrow" color="textMuted">
              {step.eyebrow}
            </Text>
            <Text variant="question" accessibilityRole="header">
              {step.question}
            </Text>
            {step.code ? <CodeBlock lang={step.code.lang} lines={step.code.lines} /> : null}
            <View style={styles.options}>
              {step.options.map((o) => (
                <OptionCard
                  key={o.id}
                  testID={`choice-${o.id}`}
                  title={o.text}
                  selected={selection === o.id}
                  disabled={checked}
                  result={checked ? (o.id === step.correct ? 'correct' : selection === o.id ? 'wrong' : undefined) : undefined}
                  onPress={() => setSelection(o.id)}
                />
              ))}
            </View>
          </>
        ) : null}

        {step.kind === 'truefalse' ? (
          <>
            <Text variant="eyebrow" color="textMuted">
              {step.eyebrow} · Verdadeiro ou falso?
            </Text>
            <View style={[styles.statement, { backgroundColor: c.surface, borderColor: c.border }]}>
              <RichText variant="question" source={step.statement} />
            </View>
            <View style={styles.options}>
              <OptionCard testID="tf-true" title="Verdadeiro" selected={selection === true} disabled={checked} result={checked ? (step.answer ? 'correct' : selection === true ? 'wrong' : undefined) : undefined} onPress={() => setSelection(true)} />
              <OptionCard testID="tf-false" title="Falso" selected={selection === false} disabled={checked} result={checked ? (!step.answer ? 'correct' : selection === false ? 'wrong' : undefined) : undefined} onPress={() => setSelection(false)} />
            </View>
          </>
        ) : null}

        {step.kind === 'order' ? (
          <>
            <Text variant="eyebrow" color="textMuted">
              {step.eyebrow}
            </Text>
            <Text variant="question" accessibilityRole="header">
              {step.prompt}
            </Text>
            <OrderBoard
              items={step.items}
              placed={Array.isArray(selection) ? selection : []}
              slots={step.solution.length}
              onChange={(p) => setSelection(p)}
              locked={checked}
              states={
                checked && Array.isArray(selection)
                  ? selection.map((sid, i) => (sid === step.solution[i] ? 'ok' : 'wrong'))
                  : undefined
              }
            />
          </>
        ) : null}

        {step.kind === 'summary' ? (
          <>
            <Text variant="eyebrow" color="textMuted">
              Revisão
            </Text>
            <Text variant="title" accessibilityRole="header">
              O que fica desta aula
            </Text>
            <View style={styles.points}>
              {step.points.map((p) => (
                <View key={p} style={styles.point}>
                  <View style={[styles.check, { backgroundColor: c.successSoft }]}>
                    <Check size={16} color={c.success} strokeWidth={3} />
                  </View>
                  <Text variant="bodyStrong" style={styles.flex}>
                    {p}
                  </Text>
                </View>
              ))}
            </View>
            <View style={[styles.objective, { backgroundColor: c.surfaceMuted }]}>
              <Text variant="eyebrow" color="textMuted">
                Onde usar
              </Text>
              <RichText source={step.whereToUse} variant="callout" />
            </View>
          </>
        ) : null}
      </Animated.View>

      <Sheet visible={confirmExit} onClose={() => setConfirmExit(false)} label="Sair da aula">
        <Text variant="title">Sair da aula?</Text>
        <Text variant="body" color="textMuted">
          As respostas desta aula já contam para a sua revisão, mas a aula só fica concluída quando você chegar ao final.
        </Text>
        <Button label="Continuar estudando" onPress={() => setConfirmExit(false)} />
        <Button label="Sair" variant="outline" onPress={() => { setConfirmExit(false); exit(); }} testID="confirm-exit" />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  step: { gap: space.lg, paddingTop: space.sm },
  art: { alignItems: 'center' },
  reading: { fontSize: 17, lineHeight: 27 },
  objective: { borderRadius: radius.md, padding: space.lg, gap: space.xs },
  outline: { gap: space.sm },
  outlineItem: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  technical: { gap: space.sm },
  techToggle: { flexDirection: 'row', alignItems: 'center', gap: space.xs, alignSelf: 'flex-start', paddingVertical: space.sm, paddingHorizontal: space.md, borderWidth: 1, borderRadius: radius.sm, minHeight: 40 },
  techBody: { borderLeftWidth: 3, paddingLeft: space.md },
  sequence: { gap: space.md, paddingVertical: space.sm },
  seqItem: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 36 },
  seqNum: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  seqLine: { position: 'absolute', left: 14, top: 30, width: 2, height: space.md + 6 },
  options: { gap: space.md },
  statement: { borderWidth: 1, borderRadius: radius.lg, padding: space.xl },
  points: { gap: space.md },
  point: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  check: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  review: { gap: space.sm },
});
