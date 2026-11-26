import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, CircleHelp, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { CheckQuiz } from '@/components/learning/CheckQuiz';
import { VideoBoard } from '@/components/learning/VideoBoard';
import { Mascot } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { ListGroup, ListRow } from '@/components/ui/List';
import { StepDots } from '@/components/ui/Progress';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { checksOf } from '@/content/videoChecks';
import { subjectById, videoById, videoMinutes, videosOf } from '@/content/videoLessons';
import { useLayout } from '@/hooks/useLayout';
import { useTeaching } from '@/hooks/useTeaching';
import { useMouth } from '@/lib/mouth';
import { sample, withShuffledOptions } from '@/lib/random';
import { speak, stopSpeaking } from '@/lib/speech';
import { useVideos } from '@/store/videos';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Status = 'idle' | 'playing' | 'paused' | 'done';

/** Respiro entre uma cena e a próxima, como um professor que troca o slide. */
const BETWEEN_SCENES_MS = 450;

/**
 * Videoaula: o mascote explica cena por cena, falando com a voz do app e mexendo a boca junto
 * com ela (lib/mouth), enquanto o quadro mostra o código, a lista ou o número da cena.
 * A legenda fica sempre visível. Sai da tela ou o app vai para o fundo: pausa.
 */
export default function VideoLessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const { wide } = useLayout();
  const video = videoById(id ?? '');
  const subject = video ? subjectById(video.subject) : undefined;
  const markWatched = useVideos((s) => s.markWatched);
  const teaching = useTeaching();
  /** "Entendeu?": fechado, respondendo, ou o resultado (acertos de primeira). */
  const [check, setCheck] = useState<{ phase: 'off' } | { phase: 'quiz'; key: number } | { phase: 'result'; right: number; total: number }>({ phase: 'off' });
  // Perguntas sorteadas a cada vez que o "Entendeu?" abre (quantas, depende da idade).
  const quiz = useMemo(
    () => (check.phase === 'quiz' && video ? sample(`video:${video.id}`, checksOf(video.id), teaching.checkSize).map(withShuffledOptions) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [check.phase === 'quiz' ? check.key : -1, video?.id],
  );

  const [scene, setScene] = useState(0);
  const [status, setStatus] = useState<Status>('idle');
  /** Cada play, pausa ou pulo ganha um número: a fala de antes não avança a aula. */
  const run = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mouth = useMouth(status === 'playing');

  const halt = useCallback(() => {
    run.current += 1;
    clearTimeout(timer.current);
    stopSpeaking();
  }, []);

  const playFrom = useCallback(
    (index: number) => {
      if (!video) return;
      halt();
      const mine = run.current;
      setScene(index);
      setStatus('playing');
      setCheck({ phase: 'off' });
      const say = (i: number) => {
        void speak(
          video.scenes[i].say,
          'pt-BR',
          () => {
            if (mine !== run.current) return;
            if (i + 1 >= video.scenes.length) {
              setStatus('done');
              markWatched(video.id);
              return;
            }
            timer.current = setTimeout(() => {
              if (mine !== run.current) return;
              setScene(i + 1);
              say(i + 1);
            }, BETWEEN_SCENES_MS);
          },
          // Crianças: voz um pouco mais calma; adultos, um pouco mais rápida (domain/teaching).
          { rate: teaching.videoRate },
        );
      };
      say(index);
    },
    [video, halt, markWatched, teaching.videoRate],
  );

  const pause = useCallback(() => {
    halt();
    setStatus('paused');
  }, [halt]);

  // Saiu da tela: para de falar. App foi para o fundo: pausa.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') pause();
    });
    return () => {
      sub.remove();
      halt();
    };
  }, [halt, pause]);

  if (!video || !subject) {
    return (
      <Screen topBar={<TopBar title="Videoaula" fallbackHref="/learn" />}>
        <Text variant="body">Esta videoaula não existe mais.</Text>
      </Screen>
    );
  }

  const current = video.scenes[scene];
  const done = status === 'done';
  const playing = status === 'playing';
  const last = scene === video.scenes.length - 1;
  const others = videosOf(video.subject).filter((v) => v.id !== video.id);
  // A aula seguinte da matéria (curiosidades não têm sequência).
  const lessons = videosOf(video.subject, 'aula');
  const nextLesson = video.kind === 'aula' ? lessons[lessons.findIndex((v) => v.id === video.id) + 1] : undefined;

  const main =
    status === 'idle'
      ? { label: 'Assistir', icon: Play, onPress: () => playFrom(0) }
      : playing
        ? { label: 'Pausar', icon: Pause, onPress: pause }
        : done
          ? { label: 'Assistir de novo', icon: RotateCcw, onPress: () => playFrom(0) }
          : { label: 'Continuar', icon: Play, onPress: () => playFrom(scene) };

  const jump = (to: number) => (playing ? playFrom(to) : (halt(), setScene(to), setStatus('paused')));

  const mascot = (
    <Mascot
      pose={done ? 'celebrate' : (current.pose ?? 'point')}
      face={done ? 'joy' : current.face}
      size={wide ? 220 : 150}
      animate={false}
      interactive={false}
      mouth={playing ? (mouth ?? 'X') : null}
      label={playing ? 'Mascote explicando a aula' : 'Mascote da aula'}
    />
  );

  return (
    <Screen topBar={<TopBar title={subject.name} fallbackHref={{ pathname: '/subject/[id]', params: { id: subject.id } }} width="wide" />} width="wide" gap={space.xl}>
      <View style={styles.head}>
        <Text variant="eyebrow" color="textMuted">
          {video.kind === 'aula' ? 'Videoaula' : 'Curiosidade'} · {videoMinutes(video)} min
        </Text>
        <Text variant="title" accessibilityRole="header">
          {video.title}
        </Text>
        {status === 'idle' && checksOf(video.id).length ? (
          <Text variant="callout" color="textMuted" testID="video-hello">
            {teaching.videoHello}
          </Text>
        ) : null}
      </View>

      <View style={[styles.stage, wide && styles.stageWide, { backgroundColor: c.hero }]} testID="video-stage">
        {wide ? <View style={styles.mascotWide}>{mascot}</View> : null}
        <View style={styles.flex}>
          <Animated.View key={done ? 'fim' : scene} entering={FadeIn.duration(280)} style={[styles.board, { backgroundColor: c.heroRaised }]}>
            {done ? (
              <VideoBoard board={{ kind: 'title', title: 'Aula concluída!', subtitle: 'Mandou bem. Que tal a próxima?' }} />
            ) : (
              <VideoBoard board={current.board} />
            )}
          </Animated.View>
          <View style={styles.talk}>
            {wide ? null : mascot}
            <Text
              variant="callout"
              color={c.onHero}
              style={styles.flex}
              accessibilityLiveRegion="polite"
              testID="video-caption">
              {done ? 'Fim da aula. Você pode assistir de novo ou seguir para a próxima.' : current.say}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.controls}>
        <IconButton icon={SkipBack} label="Cena anterior" onPress={() => jump(Math.max(0, scene - 1))} testID="video-prev" />
        <View style={styles.flex}>
          <Button label={main.label} icon={main.icon} onPress={main.onPress} testID="video-play" />
        </View>
        <IconButton
          icon={SkipForward}
          label="Próxima cena"
          onPress={() => (last ? undefined : jump(scene + 1))}
          testID="video-next"
        />
      </View>
      <View style={styles.progress}>
        <StepDots total={video.scenes.length} current={scene} label={`Cena ${scene + 1} de ${video.scenes.length}`} />
        <Text variant="small" color="textMuted">
          Cena {scene + 1} de {video.scenes.length}
        </Text>
      </View>

      {done && checksOf(video.id).length ? (
        <Section title="Entendeu?">
          {check.phase === 'quiz' ? (
            <CheckQuiz checks={quiz} testID="video-check" onDone={(right, total) => setCheck({ phase: 'result', right, total })} />
          ) : check.phase === 'result' ? (
            <View style={styles.result} testID="video-check-result">
              <Text variant="heading">
                Você acertou {check.right} de {check.total}.
              </Text>
              <Text variant="body" color="textMuted">
                {check.right === check.total
                  ? 'Ficou claro! Pode seguir para a próxima aula.'
                  : 'Vale assistir de novo as cenas que ficaram confusas. As perguntas mudam a cada vez.'}
              </Text>
              <Button label="Outras perguntas" variant="outline" icon={RotateCcw} onPress={() => setCheck({ phase: 'quiz', key: Date.now() })} />
            </View>
          ) : (
            <Button
              label={`Responder ${Math.min(teaching.checkSize, checksOf(video.id).length)} perguntas`}
              icon={CircleHelp}
              onPress={() => setCheck({ phase: 'quiz', key: Date.now() })}
              testID="video-check-start"
            />
          )}
        </Section>
      ) : null}

      {others.length ? (
        <Section title={`Mais de ${subject.name}`}>
          <ListGroup>
            {others.map((v) => (
              <ListRow
                key={v.id}
                testID={`video-next-${v.id}`}
                title={v.title}
                subtitle={`${v.kind === 'aula' ? 'Videoaula' : 'Curiosidade'} · ${videoMinutes(v)} min`}
                onPress={() => router.replace({ pathname: '/video/[id]', params: { id: v.id } })}
              />
            ))}
          </ListGroup>
        </Section>
      ) : null}
      {done && nextLesson ? (
        <Button
          label={`Próxima aula: ${nextLesson.title}`}
          icon={ArrowRight}
          onPress={() => router.replace({ pathname: '/video/[id]', params: { id: nextLesson.id } })}
          testID="video-next-lesson"
        />
      ) : null}
      {done ? (
        <Button
          label={`Voltar para ${subject.name}`}
          variant="outline"
          icon={ArrowRight}
          onPress={() => router.replace({ pathname: '/subject/[id]', params: { id: subject.id } })}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { gap: space.xs },
  stage: { borderRadius: radius.lg, padding: space.lg, gap: space.lg },
  stageWide: { flexDirection: 'row', alignItems: 'center', padding: space.xl },
  mascotWide: { alignItems: 'center', justifyContent: 'flex-end' },
  board: { borderRadius: radius.md, padding: space.lg, minHeight: 190, justifyContent: 'center' },
  talk: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.md },
  controls: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  progress: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  result: { gap: space.md },
});
