import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Lightbulb,
  type LucideIcon,
  MessageCircle,
  RotateCcw,
  Type,
  Volume2,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Scene } from '@/components/art/Scenes';
import { CodeBlock } from '@/components/learning/CodeBlock';
import { FeedbackPanel } from '@/components/learning/Feedback';
import { ListenButton } from '@/components/learning/ListenButton';
import { OrderBoard } from '@/components/learning/OrderBoard';
import { ReadingSheet } from '@/components/learning/ReadingSheet';
import { ResultView } from '@/components/learning/ResultView';
import { RichText } from '@/components/learning/RichText';
import { Mascot, MascotHead, MascotSay, MascotTip, SpeechBubble, type MascotFace } from '@/components/mascot/Mascot';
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
import { gradedSteps, type LessonStep, passMark } from '@/content/lessons';
import { lessonById } from '@/content/live';
import { speechFor } from '@/domain/lessonSpeech';
import { spoken } from '@/domain/spoken';
import { useReading } from '@/hooks/useReading';
import { haptic } from '@/lib/haptics';
import { isHovered } from '@/lib/interaction';
import { rewards } from '@/services/rewards';
import { useIsSaved, useLibrary } from '@/store/library';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Answer = { correct: boolean; conceptId: string };
type Selection = string | boolean | string[] | null;
type Graded = Extract<LessonStep, { kind: 'choice' | 'truefalse' | 'order' }>;

const isGraded = (s: LessonStep): s is Graded => s.kind === 'choice' || s.kind === 'truefalse' || s.kind === 'order';

function evaluate(step: LessonStep, sel: Selection): boolean {
  if (step.kind === 'choice') return sel === step.correct;
  if (step.kind === 'truefalse') return sel === step.answer;
  if (step.kind === 'order') return Array.isArray(sel) && sel.join() === step.solution.join();
  return true;
}

/** Expressão do mascote para cada tipo de etapa. */
const guideFace: Record<LessonStep['kind'], MascotFace> = {
  intro: 'happy',
  explain: 'happy',
  steps: 'focus',
  code: 'focus',
  choice: 'curious',
  truefalse: 'curious',
  order: 'curious',
  summary: 'joy',
};

/**
 * Aula guiada pelo mascote, pensada também para quem tem dificuldade de aprender:
 * uma ideia por etapa, fala curta do mascote com o essencial, "Ouvir" em todas as
 * etapas, "Explicar de outro jeito", dica antes de responder (sem perder pontos),
 * alternativas já tentadas ficam de lado, voltar a qualquer momento e texto ajustável.
 */
export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const { read, prose } = useReading();
  // A aula fica como estava ao abrir: o catálogo pode mudar, a aula em andamento não.
  const lesson = useMemo(() => lessonById(id), [id]);
  const saved = useIsSaved('lesson', id);
  const toggle = useLibrary((s) => s.toggle);

  const [index, setIndex] = useState(0);
  const [selection, setSelection] = useState<Selection>(null);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [showTechnical, setShowTechnical] = useState(false);
  const [analogyShown, setAnalogyShown] = useState(false);
  const [hintShown, setHintShown] = useState(false);
  const [eliminated, setEliminated] = useState<string[]>([]);
  const [finished, setFinished] = useState<{ xp: number; passed: boolean } | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [readingOpen, setReadingOpen] = useState(false);

  if (!lesson) {
    return (
      <Screen topBar={<TopBar leading="close" />}>
        <MascotSay pose="think" text="Não encontrei esta aula. Que tal escolher outra em Aprender?" />
        <Button label="Voltar ao início" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const assessment = lesson.kind === 'assessment';
  const step = lesson.steps[index];
  const total = lesson.steps.length;
  const graded = gradedSteps(lesson);
  const correctCount = Object.values(answers).filter((a) => a.correct).length;

  const resetStep = () => {
    setSelection(null);
    setChecked(false);
    setShowTechnical(false);
    setAnalogyShown(false);
    setHintShown(false);
    setEliminated([]);
  };
  const goNext = () => {
    resetStep();
    if (index < total - 1) setIndex(index + 1);
  };
  const goBack = () => {
    resetStep();
    if (index > 0) setIndex(index - 1);
  };

  const check = () => {
    const ok = evaluate(step, selection);
    setChecked(true);
    if (ok) haptic.success();
    else haptic.error();
    // Só a primeira tentativa conta para a nota; todas alimentam a revisão.
    if (isGraded(step)) {
      rewards.answer(step.conceptId, ok);
      if (!answers[index]) setAnswers({ ...answers, [index]: { correct: ok, conceptId: step.conceptId } });
    }
  };

  /** Tentar de novo: a alternativa errada sai do caminho e, nas aulas, a dica aparece. */
  const retry = () => {
    if (step.kind === 'choice' && typeof selection === 'string') setEliminated([...eliminated, selection]);
    setSelection(step.kind === 'order' ? [] : null);
    setChecked(false);
    if (!assessment && isGraded(step) && step.hint) setHintShown(true);
  };

  const finish = () => {
    const passed = !assessment || correctCount >= passMark(lesson);
    const xp = passed ? rewards.lessonCompleted(lesson.id) : 0;
    setFinished({ xp, passed });
  };

  const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const requestExit = () => (index > 0 && !finished ? setConfirmExit(true) : exit());

  // ── Resultado ──
  if (finished) {
    const wrong = Object.values(answers).filter((a) => !a.correct);
    const reviewIds = [...new Set(wrong.map((w) => w.conceptId))];
    return (
      <Screen
        topBar={<TopBar leading="close" onLeadingPress={exit} />}
        footer={
          <>
            {finished.passed && lesson.next ? (
              <Button label={lesson.next.label} icon={ArrowRight} onPress={() => router.replace(lesson.next!.href)} testID="lesson-next" />
            ) : null}
            {finished.passed && lesson.assessmentId && lessonById(lesson.assessmentId) ? (
              <Button
                label="Fazer a prova desta aula"
                variant="outline"
                leadingIcon={ClipboardCheck}
                onPress={() => router.replace({ pathname: '/lesson/[id]', params: { id: lesson.assessmentId! } })}
                testID="lesson-assessment"
              />
            ) : null}
            {!finished.passed ? (
              <Button
                label="Refazer a prova"
                leadingIcon={RotateCcw}
                onPress={() => {
                  setAnswers({});
                  resetStep();
                  setIndex(0);
                  setFinished(null);
                }}
              />
            ) : null}
            {finished.passed && assessment ? (
              <Button label="Ver outras provas" variant="outline" onPress={() => router.replace('/learn')} />
            ) : null}
            <Button label="Voltar ao início" variant="quiet" onPress={() => router.replace('/')} />
          </>
        }>
        <ResultView
          passed={finished.passed}
          eyebrow={assessment ? 'Resultado da prova' : 'Aula concluída'}
          title={finished.passed ? (assessment ? 'Aprovado!' : 'Mandou bem!') : 'Quase lá'}
          body={
            finished.passed
              ? `Você concluiu “${lesson.title}”.`
              : `Você acertou ${correctCount} de ${graded.length}. Para passar, são ${passMark(lesson)}. Revise os pontos abaixo e tente de novo — sem pressa.`
          }
          xp={finished.xp}
          stats={[
            { label: 'acertos de primeira', value: `${correctCount}/${graded.length}` },
            { label: 'minutos', value: String(lesson.minutes) },
          ]}>
          {reviewIds.length > 0 ? (
            <View style={styles.review}>
              <MascotTip
                face="wink"
                text="Errar faz parte de aprender. O que ficou difícil volta na **Revisão inteligente**, em Aprender, explicado de novo."
              />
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
  const backButton =
    index > 0 ? <Button label="Voltar" variant="outline" leadingIcon={ArrowLeft} block={false} onPress={goBack} testID="lesson-back" /> : null;

  const footer = (() => {
    if (isGraded(step)) {
      if (!checked) {
        const ready = step.kind === 'order' ? Array.isArray(selection) && selection.length === step.solution.length : selection !== null;
        return (
          <View style={styles.row}>
            {backButton}
            <Button label="Verificar" onPress={check} disabled={!ready} testID="lesson-check" style={styles.flex} />
          </View>
        );
      }
      const optionFeedback = step.kind === 'choice' && !ok ? step.options.find((o) => o.id === selection)?.feedback : undefined;
      return (
        <FeedbackPanel
          testID="lesson-feedback"
          status={ok ? 'correct' : 'incorrect'}
          title={ok ? spoken.lesson.right : spoken.lesson.wrong}
          body={spoken.lesson.body(step.explanation, optionFeedback, assessment)}
          actionLabel="Continuar"
          onAction={goNext}
          secondary={ok ? undefined : { label: 'Tentar de novo', onPress: retry }}
        />
      );
    }
    const primaryLabel =
      step.kind === 'intro' ? 'Começar' : step.kind === 'summary' ? 'Concluir' : step.kind === 'explain' ? 'Entendi, continuar' : 'Continuar';
    return (
      <>
        {step.kind === 'explain' && step.analogy && !analogyShown ? (
          <Button
            label="Não entendi bem: explicar de outro jeito"
            variant="quiet"
            compact
            leadingIcon={MessageCircle}
            onPress={() => setAnalogyShown(true)}
            testID="lesson-analogy"
          />
        ) : null}
        <View style={styles.row}>
          {backButton}
          <Button
            label={primaryLabel}
            icon={step.kind === 'summary' ? Check : ArrowRight}
            onPress={step.kind === 'summary' ? finish : goNext}
            testID={step.kind === 'summary' ? 'lesson-finish' : 'lesson-continue'}
            style={styles.flex}
          />
        </View>
      </>
    );
  })();

  /** Cabeçalho de cada etapa: onde estou + ouvir. */
  const stepHead = (label: string) => (
    <View style={styles.stepHead}>
      <Text variant="eyebrow" color="textMuted" style={styles.flex}>
        Passo {index + 1} de {total} · {label}
      </Text>
      <ListenButton text={speechFor(lesson, step)} testID="lesson-listen" />
    </View>
  );

  const guide = step.say && step.kind !== 'intro' && step.kind !== 'summary' ? (
    <MascotTip face={guideFace[step.kind]} text={step.say} textStyle={read('callout')} testID="lesson-guide" />
  ) : null;

  /** Dica antes de responder (só nas aulas; nas provas, todos respondem nas mesmas condições). */
  const hintArea =
    isGraded(step) && step.hint && !assessment ? (
      hintShown ? (
        <MascotTip face="think" text={step.hint} textStyle={read('callout')} testID="lesson-hint" />
      ) : !checked ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Mostra uma dica do mascote. Não tira pontos."
          onPress={() => setHintShown(true)}
          testID="lesson-hint-button"
          style={(s) => [styles.hintButton, { borderColor: c.border, backgroundColor: s.pressed || isHovered(s) ? c.surfaceMuted : c.surface }]}>
          <MascotHead size={30} face="wink" />
          <Lightbulb size={16} color={c.warning} />
          <Text variant="caption" style={styles.flex}>
            Pedir dica <Text variant="caption" color="textMuted">· não tira pontos</Text>
          </Text>
        </Pressable>
      ) : null
    ) : null;

  const tools: { icon: LucideIcon; text: string }[] = assessment
    ? [
        { icon: Clock, text: 'Sem limite de tempo' },
        { icon: Volume2, text: 'Ouvir cada pergunta' },
        { icon: RotateCcw, text: 'Pode tentar de novo' },
        { icon: Type, text: 'Texto maior em Aa' },
      ]
    : [
        { icon: Volume2, text: 'Ouvir o texto' },
        { icon: Lightbulb, text: 'Pedir dica' },
        { icon: MessageCircle, text: 'Explicar de outro jeito' },
        { icon: Type, text: 'Texto maior em Aa' },
      ];

  return (
    <Screen
      topBar={
        <TopBar
          leading="close"
          onLeadingPress={requestExit}
          center={<ProgressBar value={(index + 1) / total} height={8} color={c.accent} label={`Passo ${index + 1} de ${total}`} />}
          right={
            <View style={styles.topActions}>
              <IconButton icon={Type} label="Ajustes de leitura" onPress={() => setReadingOpen(true)} testID="lesson-reading" />
              <IconButton
                icon={Bookmark}
                label={saved ? 'Remover aula dos favoritos' : 'Favoritar aula'}
                active={saved}
                onPress={() => {
                  toggle('lesson', lesson.id);
                  rewards.librarySaved();
                }}
              />
            </View>
          }
        />
      }
      footer={footer}>
      <Animated.View key={index} entering={FadeInDown.duration(240)} style={styles.step} testID={`lesson-step-${step.kind}`}>
        {step.kind === 'intro' ? (
          <>
            <View style={styles.stepHead}>
              <Text variant="eyebrow" color="textMuted" style={styles.flex}>
                {assessment ? 'Prova' : 'Microaula'} · {lesson.minutes} min · {lesson.level}
              </Text>
              <ListenButton text={speechFor(lesson, step)} testID="lesson-listen" />
            </View>
            <Text variant="display" accessibilityRole="header">
              {lesson.title}
            </Text>
            <View style={[styles.mascotStage, { backgroundColor: c.surfaceMuted, borderColor: c.border }]}>
              <Mascot pose={assessment ? 'laptop' : 'point'} face={assessment ? 'focus' : 'happy'} size={120} />
            </View>
            {/* O mascote do palco é quem fala: só o balão, sem repetir a figura. */}
            <SpeechBubble
              text={step.say ?? 'Oi! Vou estudar com você. Vá no seu ritmo.'}
              textStyle={read('callout')}
              testID="lesson-mascot-intro"
            />
            <View style={[styles.objective, { backgroundColor: c.surfaceMuted }]}>
              <Text variant="eyebrow" color="textMuted">
                Objetivo
              </Text>
              <Text variant="bodyStrong" style={read('bodyStrong')}>
                {step.objective}
              </Text>
            </View>
            <View style={styles.outline}>
              {step.outline.map((o, i) => (
                <View key={o} style={styles.outlineItem}>
                  <Text variant="eyebrow" color="accent">
                    {String(i + 1).padStart(2, '0')}
                  </Text>
                  <Text variant="callout" style={read('callout')}>
                    {o}
                  </Text>
                </View>
              ))}
            </View>
            <View style={[styles.tools, { borderColor: c.border }]}>
              <Text variant="eyebrow" color="textMuted">
                {assessment ? 'Nesta prova' : 'Nesta aula você pode'}
              </Text>
              <View style={styles.toolGrid}>
                {tools.map((tool) => (
                  <View key={tool.text} style={styles.tool}>
                    <tool.icon size={18} color={c.primary} />
                    <Text variant="caption" style={styles.flex}>
                      {tool.text}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </>
        ) : null}

        {step.kind === 'explain' ? (
          <>
            {stepHead(step.eyebrow)}
            <Text variant="title" accessibilityRole="header">
              {step.title}
            </Text>
            {step.art ? (
              <View style={styles.art}>
                <Scene id={step.art} width={260} />
              </View>
            ) : null}
            <RichText source={step.body} variant="body" style={prose()} />
            {guide}
            {analogyShown && step.analogy ? (
              <MascotTip face="wink" text={`**Outro jeito de ver:** ${step.analogy}`} textStyle={read('callout')} testID="lesson-analogy-text">
                <ListenButton text={step.analogy} />
              </MascotTip>
            ) : null}
            {step.technical ? (
              <View style={styles.technical}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: showTechnical }}
                  onPress={() => setShowTechnical(!showTechnical)}
                  style={(s) => [styles.techToggle, { borderColor: c.border, backgroundColor: isHovered(s) ? c.surfaceMuted : 'transparent' }]}>
                  <Text variant="caption" color="primary">
                    {showTechnical ? 'Ocultar explicação técnica' : 'Quero me aprofundar (explicação técnica)'}
                  </Text>
                  {showTechnical ? <ChevronUp size={16} color={c.primary} /> : <ChevronDown size={16} color={c.primary} />}
                </Pressable>
                {showTechnical ? (
                  <Animated.View entering={FadeIn.duration(180)} style={[styles.techBody, { borderLeftColor: c.primary }]}>
                    <RichText source={step.technical} variant="callout" color="textMuted" style={read('callout')} />
                  </Animated.View>
                ) : null}
              </View>
            ) : null}
          </>
        ) : null}

        {step.kind === 'steps' ? (
          <>
            {stepHead(step.eyebrow)}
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
                  <Text variant="bodyStrong" style={[styles.flex, read('bodyStrong')]}>
                    {s}
                  </Text>
                </Animated.View>
              ))}
            </View>
            <Text variant="callout" color="textMuted" style={read('callout')}>
              {step.caption}
            </Text>
            {guide}
          </>
        ) : null}

        {step.kind === 'code' ? (
          <>
            {stepHead(step.eyebrow)}
            <Text variant="title" accessibilityRole="header">
              {step.title}
            </Text>
            <RichText source={step.body} variant="body" style={prose()} />
            <CodeBlock lang={step.lang} lines={step.lines} />
            {guide}
          </>
        ) : null}

        {step.kind === 'choice' ? (
          <>
            {stepHead(step.eyebrow)}
            <Text variant="question" accessibilityRole="header" style={read('question')}>
              {step.question}
            </Text>
            {step.code ? <CodeBlock lang={step.code.lang} lines={step.code.lines} /> : null}
            {hintArea}
            <View style={styles.options}>
              {step.options.map((o) => {
                const out = eliminated.includes(o.id) && !checked;
                return (
                  <OptionCard
                    key={o.id}
                    testID={`choice-${o.id}`}
                    title={o.text}
                    description={out ? 'Você já tentou esta' : undefined}
                    selected={selection === o.id}
                    disabled={checked || out}
                    textStyle={read('subheading')}
                    result={checked ? (o.id === step.correct ? 'correct' : selection === o.id ? 'wrong' : undefined) : undefined}
                    onPress={() => setSelection(o.id)}
                  />
                );
              })}
            </View>
          </>
        ) : null}

        {step.kind === 'truefalse' ? (
          <>
            {stepHead(`${step.eyebrow} · Verdadeiro ou falso?`)}
            <View style={[styles.statement, { backgroundColor: c.surface, borderColor: c.border }]}>
              <RichText variant="question" source={step.statement} style={read('question')} />
            </View>
            {hintArea}
            <View style={styles.options}>
              <OptionCard
                testID="tf-true"
                title="Verdadeiro"
                selected={selection === true}
                disabled={checked}
                textStyle={read('subheading')}
                result={checked ? (step.answer ? 'correct' : selection === true ? 'wrong' : undefined) : undefined}
                onPress={() => setSelection(true)}
              />
              <OptionCard
                testID="tf-false"
                title="Falso"
                selected={selection === false}
                disabled={checked}
                textStyle={read('subheading')}
                result={checked ? (!step.answer ? 'correct' : selection === false ? 'wrong' : undefined) : undefined}
                onPress={() => setSelection(false)}
              />
            </View>
          </>
        ) : null}

        {step.kind === 'order' ? (
          <>
            {stepHead(step.eyebrow)}
            <Text variant="question" accessibilityRole="header" style={read('question')}>
              {step.prompt}
            </Text>
            {hintArea}
            <OrderBoard
              items={step.items}
              placed={Array.isArray(selection) ? selection : []}
              slots={step.solution.length}
              onChange={(p) => setSelection(p)}
              locked={checked}
              states={checked && Array.isArray(selection) ? selection.map((sid, i) => (sid === step.solution[i] ? 'ok' : 'wrong')) : undefined}
            />
          </>
        ) : null}

        {step.kind === 'summary' ? (
          <>
            {stepHead('Revisão')}
            <Text variant="title" accessibilityRole="header">
              {assessment ? 'O que esta prova mostrou' : 'O que fica desta aula'}
            </Text>
            <MascotSay pose="celebrate" face="joy" size={104} text={step.say ?? 'Você chegou ao fim. Muito bem!'} textStyle={read('callout')} />
            <View style={styles.points}>
              {step.points.map((p) => (
                <View key={p} style={styles.point}>
                  <View style={[styles.check, { backgroundColor: c.successSoft }]}>
                    <Check size={16} color={c.success} strokeWidth={3} />
                  </View>
                  <RichText variant="bodyStrong" source={p} style={[styles.flex, read('bodyStrong')]} />
                </View>
              ))}
            </View>
            <View style={[styles.objective, { backgroundColor: c.surfaceMuted }]}>
              <Text variant="eyebrow" color="textMuted">
                Onde usar
              </Text>
              <RichText source={step.whereToUse} variant="callout" style={read('callout')} />
            </View>
          </>
        ) : null}
      </Animated.View>

      <ReadingSheet visible={readingOpen} onClose={() => setReadingOpen(false)} />

      <Sheet visible={confirmExit} onClose={() => setConfirmExit(false)} label={assessment ? 'Sair da prova' : 'Sair da aula'}>
        <MascotHead size={56} face="think" />
        <Text variant="title">{assessment ? 'Sair da prova?' : 'Sair da aula?'}</Text>
        <Text variant="body" color="textMuted">
          Suas respostas já contam para a revisão, mas {assessment ? 'a prova' : 'a aula'} só fica concluída quando você chegar ao final. Você pode
          voltar quando quiser.
        </Text>
        <Button label="Continuar estudando" onPress={() => setConfirmExit(false)} />
        <Button
          label="Sair"
          variant="outline"
          onPress={() => {
            setConfirmExit(false);
            exit();
          }}
          testID="confirm-exit"
        />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: space.sm },
  topActions: { flexDirection: 'row' },
  step: { gap: space.lg, paddingTop: space.sm },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 34 },
  mascotStage: { borderRadius: radius.xl, borderWidth: 1, paddingVertical: space.md, alignItems: 'center', justifyContent: 'center' },
  art: { alignItems: 'center' },
  objective: { borderRadius: radius.md, padding: space.lg, gap: space.xs },
  outline: { gap: space.sm },
  outlineItem: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  tools: { borderWidth: 1, borderRadius: radius.md, padding: space.lg, gap: space.md },
  toolGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.md },
  tool: { flexDirection: 'row', alignItems: 'center', gap: space.sm, width: '50%', paddingRight: space.sm },
  technical: { gap: space.sm },
  techToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    alignSelf: 'flex-start',
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderWidth: 1,
    borderRadius: radius.sm,
    minHeight: 40,
  },
  techBody: { borderLeftWidth: 3, paddingLeft: space.md },
  hintButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    alignSelf: 'flex-start',
    paddingVertical: space.xs,
    paddingLeft: space.xs,
    paddingRight: space.lg,
    borderWidth: 1,
    borderRadius: radius.full,
    minHeight: 44,
  },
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
