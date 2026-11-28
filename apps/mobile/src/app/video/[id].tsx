import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, CircleHelp, Flame, ListVideo, Pause, Play, RotateCcw, Shuffle, SkipBack, SkipForward, Star, Zap } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInRight, FadeInUp, ZoomIn } from 'react-native-reanimated';

import { CheckQuiz } from '@/components/learning/CheckQuiz';
import { Mascot } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { ListGroup, ListRow } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { TopBar } from '@/components/ui/TopBar';
import { EpisodeEnd } from '@/components/video/EpisodeEnd';
import { KineticCaption } from '@/components/video/KineticCaption';
import { MotionBoard } from '@/components/video/MotionBoard';
import { PauseCard } from '@/components/video/PauseCard';
import { STUDIO, subjectColors } from '@/components/video/palette';
import { Backdrop, ChapterCard, Chip, Confetti, Wipe } from '@/components/video/Studio';
import { themeOfLesson } from '@/content/themes';
import { checksOf } from '@/content/videoChecks';
import { subjectById, videoById, videosOf } from '@/content/videoLessons';
import { buildEpisode, episodeMinutes, FINISH_XP, FLASH_SECONDS, nextEpisode, pauseFeedback, pauseText, type Score } from '@/domain/episode';
import { useEpisodePlayer } from '@/hooks/useEpisodePlayer';
import { useLayout } from '@/hooks/useLayout';
import { useTeaching } from '@/hooks/useTeaching';
import { useMouth } from '@/lib/mouth';
import { sample, shuffled, withShuffledOptions } from '@/lib/random';
import { playLevelPassed } from '@/lib/sounds';
import { useProgress } from '@/store/progress';
import { useVideos } from '@/store/videos';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/** As entradas de cada parte, alternadas como cortes de um vídeo editado. */
const ENTRANCES = [ZoomIn.springify().damping(15), FadeInRight.springify().damping(16), FadeInUp.springify().damping(16)];

/**
 * Videoaula em episódio: um "estúdio" escuro com fundo em movimento, quadros animados, legenda
 * colorida palavra por palavra e o mascote falando. As aulas viram episódios de 3 a 5 minutos,
 * em capítulos, com pausas interativas e a dinâmica de cada idade (domain/episode.ts); as
 * curiosidades continuam curtas, com o "Entendeu?" no fim.
 */
export default function VideoLessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const video = videoById(id ?? '');
  if (!video) {
    return (
      <Screen topBar={<TopBar title="Videoaula" fallbackHref="/learn" />}>
        <Text variant="body">Esta videoaula não existe mais.</Text>
      </Screen>
    );
  }
  return <EpisodeScreen key={video.id} videoId={video.id} />;
}

function EpisodeScreen({ videoId }: { videoId: string }) {
  const router = useRouter();
  const { c } = useTheme();
  const { wide, width } = useLayout();
  const narrow = width < 520;
  const video = videoById(videoId)!;
  const subject = subjectById(video.subject)!;
  const theme = themeOfLesson(video.id);
  const teaching = useTeaching();
  const age = teaching.id;
  const markWatched = useVideos((s) => s.markWatched);
  const addXp = useProgress((s) => s.addXp);
  // Alternativas embaralhadas e perguntas em outra ordem a cada vez que o episódio abre.
  const [episode] = useState(() => buildEpisode(video, age, { turn: withShuffledOptions, order: shuffled }));
  const isEpisode = episode.chapters.length > 1;
  const [earned, setEarned] = useState(0);

  const onFinish = (score: Score) => {
    const first = !useVideos.getState().watched[video.id];
    markWatched(video.id);
    if (!isEpisode) return;
    playLevelPassed();
    const xp = first ? FINISH_XP + score.xp : 0;
    if (xp) addXp(xp);
    setEarned(xp);
  };
  const player = useEpisodePlayer(episode, { age, rate: teaching.videoRate, onFinish });
  const { index, status, pause, score } = player;
  const playing = status === 'playing';
  const done = status === 'done';
  const beat = episode.beats[index];
  const mouth = useMouth(playing);
  const colors = subjectColors(video.subject);

  // "Entendeu?" das curiosidades: perguntas sorteadas a cada vez que abre.
  const [check, setCheck] = useState<{ phase: 'off' } | { phase: 'quiz'; key: number } | { phase: 'result'; right: number; total: number }>({ phase: 'off' });
  const quiz = useMemo(
    () => (check.phase === 'quiz' ? sample(`video:${video.id}`, checksOf(video.id), teaching.checkSize).map(withShuffledOptions) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [check.phase === 'quiz' ? check.key : -1, video.id],
  );

  const lessons = videosOf(video.subject, 'aula');
  const number = lessons.findIndex((v) => v.id === video.id) + 1;
  const next = nextEpisode(video);
  const others = videosOf(video.subject).filter((v) => v.id !== video.id);
  const minutes = episodeMinutes(video, age);

  // O início de cada capítulo (para os botões de pular e a lista).
  const starts = episode.chapters.map((_, n) => episode.beats.findIndex((b) => b.chapter === n));
  const chapterNow = beat.chapter;
  const jumpChapter = (dir: -1 | 1) => {
    if (!isEpisode) return player.jump(index + dir);
    const start = starts[chapterNow];
    // Voltar no meio do capítulo recomeça o capítulo; no começo, vai para o anterior.
    const target = dir === -1 ? (index > start + 1 ? start : starts[Math.max(0, chapterNow - 1)]) : starts[Math.min(starts.length - 1, chapterNow + 1)];
    player.jump(target);
  };

  const main =
    status === 'idle'
      ? { label: isEpisode ? 'Assistir episódio' : 'Assistir', icon: Play, onPress: () => player.playFrom(0) }
      : playing
        ? { label: 'Pausar', icon: Pause, onPress: player.pauseVideo }
        : done
          ? { label: 'Assistir de novo', icon: RotateCcw, onPress: () => player.playFrom(0) }
          : { label: 'Continuar', icon: Play, onPress: player.resume };

  // O que a legenda mostra: a fala da cena, a pergunta, ou o retorno depois da resposta.
  const answered = pause.chosen !== null || pause.timedOut;
  const caption =
    beat.kind === 'scene'
      ? beat.scene.say
      : beat.kind === 'pause'
        ? answered
          ? pauseFeedback(beat.check, age, pause.timedOut ? 'timeout' : pause.chosen === beat.check.correct ? 'right' : 'wrong')
          : pauseText(beat)
        : `Capítulo ${beat.chapter}: ${beat.title}`;

  const mascot = (
    <Mascot
      pose={done ? 'celebrate' : beat.kind === 'pause' ? (answered ? (pause.chosen === beat.check.correct ? 'celebrate' : 'think') : 'think') : beat.kind === 'scene' ? (beat.scene.pose ?? 'point') : 'wave'}
      face={done ? 'joy' : beat.kind === 'scene' ? beat.scene.face : beat.kind === 'pause' ? 'curious' : 'happy'}
      size={wide ? 200 : narrow ? 84 : 112}
      animate={false}
      interactive={false}
      mouth={playing ? (mouth ?? 'X') : null}
      label={playing ? 'Mascote explicando a aula' : 'Mascote da aula'}
    />
  );

  const stageContent = done ? (
    <EpisodeEnd age={age} score={score} episode={isEpisode} recap={video.scenes[video.scenes.length - 1].board} xp={earned} />
  ) : beat.kind === 'chapter' ? (
    <ChapterCard number={beat.chapter} total={episode.chapters.length - 1} title={beat.title} accent={colors[0] === '#2F6BFF' ? colors[1] : colors[0]} />
  ) : beat.kind === 'pause' ? (
    <PauseCard check={beat.check} mode={beat.mode} state={pause} seconds={FLASH_SECONDS} onAnswer={player.answer} onContinue={player.continueNow} />
  ) : (
    <MotionBoard board={beat.scene.board} accent={colors[0] === '#2F6BFF' ? colors[1] : colors[0]} />
  );

  return (
    <Screen topBar={<TopBar title={subject.name} fallbackHref={{ pathname: '/subject/[id]', params: { id: subject.id } }} width="wide" />} width="wide" gap={space.xl}>
      <View style={styles.head}>
        <Text variant="eyebrow" color="textMuted">
          {isEpisode ? `Episódio ${number} de ${lessons.length}` : 'Curiosidade'} · {minutes} min
        </Text>
        <Text variant="title" accessibilityRole="header">
          {video.title}
        </Text>
        {theme ? (
          <Text variant="callout" color="textMuted">
            Tema: {theme.title}. {theme.goal}
          </Text>
        ) : null}
        {status === 'idle' && (isEpisode || checksOf(video.id).length) ? (
          <Text variant="callout" color="textMuted" testID="video-hello">
            {isEpisode ? teaching.episodeHello : teaching.videoHello}
          </Text>
        ) : null}
      </View>

      <View style={[styles.stage, wide && styles.stageWide]} testID="video-stage">
        <Backdrop colors={colors} />
        <View style={styles.hud}>
          <Chip>
            <ListVideo size={14} color={STUDIO.muted} />
            <Text variant="small" color={STUDIO.ink} numberOfLines={1} style={styles.chipText}>
              {isEpisode ? (chapterNow === 0 ? 'Abertura' : `Cap. ${chapterNow} · ${episode.chapters[chapterNow]}`) : video.title}
            </Text>
          </Chip>
          {isEpisode ? <ScoreChip age={age} score={score} /> : null}
        </View>

        <View style={[styles.body, wide && styles.bodyWide]}>
          {wide ? <View style={styles.mascotWide}>{mascot}</View> : null}
          <View style={styles.flex}>
            <Animated.View key={done ? 'fim' : index} entering={ENTRANCES[index % ENTRANCES.length]} style={styles.board}>
              {stageContent}
            </Animated.View>
          </View>
        </View>

        {status === 'idle' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={main.label}
            onPress={main.onPress}
            style={styles.poster}
            testID="video-poster">
            <View style={[styles.bigPlay, { backgroundColor: c.accent }]}>
              <Play size={30} color={c.onAccent} fill={c.onAccent} />
            </View>
          </Pressable>
        ) : null}

        {done ? null : (
          <View style={styles.talk}>
            {wide ? null : mascot}
            <View style={styles.flex}>
              <KineticCaption text={caption} board={beat.kind === 'scene' ? beat.scene.board : undefined} live={playing && beat.kind !== 'chapter'} base={player.speechBase} rate={teaching.videoRate} testID="video-caption" />
            </View>
          </View>
        )}
        <Wipe trigger={status === 'idle' ? 0 : index + 1} />
        <Confetti burst={player.burst + (done && isEpisode ? 100 : 0)} />
      </View>

      {/* A barra de capítulos: um trecho por capítulo, preenchido conforme o vídeo anda. */}
      <View style={styles.bar} accessibilityLabel={`Parte ${index + 1} de ${episode.beats.length}`} testID="video-progress">
        {episode.chapters.map((title, n) => {
          const start = starts[n];
          const end = n + 1 < starts.length ? starts[n + 1] : episode.beats.length;
          const fill = done || index >= end ? 1 : index < start ? 0 : (index - start + 1) / (end - start);
          return (
            <Pressable
              key={title + n}
              accessibilityRole="button"
              accessibilityLabel={`Ir para ${title}`}
              onPress={() => player.jump(start)}
              style={[styles.segment, { flex: isEpisode ? Math.max(1, end - start) : 1, backgroundColor: c.surfaceMuted }]}
              testID={`video-segment-${n}`}>
              <View style={[styles.segmentFill, { width: `${fill * 100}%`, backgroundColor: c.accent }]} />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.controls}>
        <IconButton icon={SkipBack} label={isEpisode ? 'Capítulo anterior' : 'Cena anterior'} onPress={() => jumpChapter(-1)} testID="video-prev" />
        <View style={styles.flex}>
          <Button label={main.label} icon={main.icon} onPress={main.onPress} testID="video-play" />
        </View>
        <IconButton icon={SkipForward} label={isEpisode ? 'Próximo capítulo' : 'Próxima cena'} onPress={() => jumpChapter(1)} testID="video-next" />
      </View>

      {done && next ? (
        <View style={[styles.nextCard, { backgroundColor: c.surfaceMuted }]}>
          <Text variant="eyebrow" color="textMuted">
            Próximo episódio
          </Text>
          <Text variant="heading">{next.title}</Text>
          <Text variant="callout" color="textMuted">
            {next.summary}
          </Text>
          <Button
            label={`Assistir: ${next.title}`}
            icon={ArrowRight}
            onPress={() => router.replace({ pathname: '/video/[id]', params: { id: next.id } })}
            testID="video-next-lesson"
          />
        </View>
      ) : null}

      {done && isEpisode ? (
        <Button
          label={`Praticar ${subject.name}`}
          variant="outline"
          icon={Shuffle}
          onPress={() => router.push({ pathname: '/practice/[id]', params: { id: subject.id } })}
          testID="video-practice"
        />
      ) : null}

      {done && !isEpisode && checksOf(video.id).length ? (
        <Section title="Entendeu?">
          {check.phase === 'quiz' ? (
            <CheckQuiz checks={quiz} testID="video-check" onDone={(right, total) => setCheck({ phase: 'result', right, total })} />
          ) : check.phase === 'result' ? (
            <View style={styles.result} testID="video-check-result">
              <Text variant="heading">
                Você acertou {check.right} de {check.total}.
              </Text>
              <Text variant="body" color="textMuted">
                {check.right === check.total ? 'Ficou claro! Pode seguir em frente.' : 'Vale assistir de novo. As perguntas mudam a cada vez.'}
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

      {isEpisode ? (
        <Section title="Capítulos">
          <ListGroup>
            {episode.chapters.map((title, n) => (
              <ListRow
                key={title + n}
                testID={`video-chapter-${n}`}
                title={n === 0 ? title : `${n}. ${title}`}
                subtitle={n === chapterNow && !done ? 'Agora' : undefined}
                onPress={() => player.jump(starts[n])}
              />
            ))}
          </ListGroup>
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
                subtitle={`${v.kind === 'aula' ? 'Episódio' : 'Curiosidade'} · ${episodeMinutes(v, age)} min`}
                onPress={() => router.replace({ pathname: '/video/[id]', params: { id: v.id } })}
              />
            ))}
          </ListGroup>
        </Section>
      ) : null}
    </Screen>
  );
}

/** A pontuação no canto do vídeo, do jeito de cada idade. */
function ScoreChip({ age, score }: { age: 'kids' | 'teens' | 'adults'; score: Score }) {
  if (age === 'kids') {
    return (
      <Chip tone="rgba(255,210,63,0.18)">
        <Star size={14} color={STUDIO.yellow} fill={STUDIO.yellow} />
        <Text variant="small" color={STUDIO.yellow} testID="video-score">
          {score.right}
        </Text>
      </Chip>
    );
  }
  if (age === 'teens') {
    return (
      <Chip tone="rgba(255,95,162,0.18)">
        <Zap size={14} color={STUDIO.yellow} />
        <Text variant="small" color={STUDIO.ink} testID="video-score">
          {score.xp} XP
        </Text>
        {score.streak >= 2 ? (
          <>
            <Flame size={14} color={STUDIO.orange} />
            <Text variant="small" color={STUDIO.orange}>
              x{score.streak}
            </Text>
          </>
        ) : null}
      </Chip>
    );
  }
  return (
    <Chip>
      <Text variant="small" color={STUDIO.ink} testID="video-score">
        {score.right}/{score.answered}
      </Text>
    </Chip>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { gap: space.xs },
  stage: { borderRadius: radius.lg, padding: space.lg, gap: space.md, overflow: 'hidden', minHeight: 420, backgroundColor: STUDIO.bg },
  stageWide: { padding: space.xl, minHeight: 480 },
  hud: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  chipText: { flexShrink: 1 },
  body: { flex: 1, gap: space.md },
  bodyWide: { flexDirection: 'row', alignItems: 'center', gap: space.xl },
  mascotWide: { alignItems: 'center', justifyContent: 'flex-end' },
  board: { borderRadius: radius.md, padding: space.lg, minHeight: 230, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: StyleSheet.hairlineWidth, borderColor: STUDIO.line },
  poster: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(6,12,34,0.35)' },
  bigPlay: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', paddingLeft: 4 },
  talk: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  bar: { flexDirection: 'row', gap: 4, height: 8 },
  segment: { height: 8, borderRadius: 4, overflow: 'hidden' },
  segmentFill: { height: 8, borderRadius: 4 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  nextCard: { gap: space.sm, padding: space.lg, borderRadius: radius.lg },
  result: { gap: space.md },
});
