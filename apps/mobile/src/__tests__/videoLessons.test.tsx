import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { courses } from '@/content/courses';
import { speechChunks } from '@/content/speechTexts';
import { checksOf } from '@/content/videoChecks';
import { subjects, videoById, videoLessons, videosOf } from '@/content/videoLessons';
import { serverChunks } from '@/lib/voices';
import { planOf } from '@/content/episodes';
import { type Beat, BETWEEN_BEATS_MS, buildEpisode, CHAPTER_MS, type Episode, FINISH_XP, FLASH_SECONDS, pauseFeedback } from '@/domain/episode';
import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { useVideos } from '@/store/videos';
import { ThemeProvider } from '@/theme/ThemeProvider';

import SubjectScreen from '@/app/subject/[id]';
import VideoLessonScreen from '@/app/video/[id]';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true };
let mockParams: { id?: string } = {};
const mockEnds: (() => void)[] = [];
const mockSpeak = jest.fn((_text: string, _lang: string, onEnd: () => void) => {
  mockEnds.push(onEnd);
  return Promise.resolve();
});

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/lib/speech', () => ({
  speak: (text: string, lang: string, onEnd: () => void) => mockSpeak(text, lang, onEnd),
  stopSpeaking: jest.fn(),
  useSpeech: () => ({ speaking: false, toggle: jest.fn() }),
}));
jest.mock('react-native-safe-area-context', () => {
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: ReactNode }) => children,
    useSafeAreaInsets: () => inset,
  };
});

const wrap = (ui: ReactNode) => render(<ThemeProvider>{ui}</ThemeProvider>);
const caption = () => screen.getByTestId('video-caption').props.accessibilityLabel as string;
type PauseBeat = Extract<Beat, { kind: 'pause' }>;

/** Assiste o episódio inteiro: termina cada fala, espera os cartões e responde as pausas. */
async function playThrough(ep: Episode, choose: (beat: PauseBeat, index: number) => 'right' | 'wrong' | 'timeout') {
  const endLast = async (ms: number) =>
    act(async () => {
      mockEnds[mockEnds.length - 1]();
      jest.advanceTimersByTime(ms);
    });
  await fireEvent.press(screen.getByTestId('video-play'));
  for (const [i, beat] of ep.beats.entries()) {
    if (beat.kind === 'chapter') {
      expect(screen.getByTestId('video-chapter-card')).toHaveTextContent(beat.title, { exact: false });
      await act(async () => jest.advanceTimersByTime(CHAPTER_MS + 10));
    } else if (beat.kind === 'scene') {
      expect(caption()).toBe(beat.scene.say);
      await endLast(BETWEEN_BEATS_MS + 10);
    } else {
      expect(screen.getByTestId('video-pause-question')).toHaveTextContent(beat.check.question);
      const how = choose(beat, i);
      if (how === 'timeout') {
        await endLast(0); // a pergunta terminou de ser lida: o relógio começa
        await act(async () => jest.advanceTimersByTime(FLASH_SECONDS * 1000 + 10));
      } else {
        const id = how === 'right' ? beat.check.correct : beat.check.options.find((o) => o.id !== beat.check.correct)!.id;
        await fireEvent.press(screen.getByTestId(`video-pause-option-${id}`));
      }
      expect(screen.getByTestId('video-pause-feedback')).toBeTruthy();
      await endLast(1300);
    }
  }
}

beforeEach(() => {
  useVideos.getState().reset();
  useProfile.setState({ ageGroup: null });
  mockEnds.length = 0;
  mockParams = {};
  jest.clearAllMocks();
});

describe('videoaulas: conteúdo', () => {
  it('cada tecnologia é uma matéria com aulas em sequência e curiosidades', () => {
    expect(subjects.map((s) => s.id)).toEqual(courses.map((c) => c.id));
    for (const s of subjects) {
      const aulas = videosOf(s.id, 'aula');
      expect(aulas.length).toBeGreaterThanOrEqual(3);
      // A introdução abre a matéria.
      expect(aulas[0].id).toBe(`${s.id}-aula`);
      expect(videosOf(s.id, 'curiosidade').length).toBeGreaterThanOrEqual(2);
    }
    expect(new Set(videoLessons.map((v) => v.id)).size).toBe(videoLessons.length);
  });

  it('toda fala tem áudio pronto na lista da voz do app', () => {
    const list = new Set(speechChunks().filter((t) => t.lang === 'pt-BR').map((t) => t.text));
    for (const v of videoLessons) {
      for (const scene of v.scenes) {
        expect(scene.say.trim().length).toBeGreaterThan(10);
        for (const chunk of serverChunks(scene.say)) expect(list.has(chunk)).toBe(true);
      }
    }
  });
});

describe('videoaulas: telas', () => {
  it('a matéria mostra a videoaula e as curiosidades', async () => {
    mockParams = { id: 'python' };
    await wrap(<SubjectScreen />);
    // A introdução aparece em destaque e na lista de aulas.
    expect(screen.getAllByText('O que é Python')).toHaveLength(2);
    expect(screen.getByText('Comece por aqui')).toBeTruthy();
    expect(screen.getByText('O nome não vem da cobra')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('subject-video-python-aula'));
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/video/[id]', params: { id: 'python-aula' } });
    expect(screen.getByTestId('subject-lesson-python-funcoes')).toBeTruthy();
  });

  it('a aula em destaque é a próxima ainda não assistida', async () => {
    useVideos.getState().markWatched('python-aula');
    mockParams = { id: 'python' };
    await wrap(<SubjectScreen />);
    expect(screen.getByText('Próxima aula')).toBeTruthy();
    expect(screen.getByTestId('subject-video-python-listas')).toBeTruthy();
  });

  it('a matéria organiza as aulas em temas, com o objetivo de cada um', async () => {
    mockParams = { id: 'python' };
    await wrap(<SubjectScreen />);
    expect(screen.getByText('Tema 2: Guardar muitos dados')).toBeTruthy();
    expect(screen.getByTestId('subject-theme-python-dados')).toHaveTextContent(/listas e dicionários/);
  });

  it('curiosidade: o mascote fala cena por cena, com legenda, e marca como assistida', async () => {
    jest.useFakeTimers();
    const video = videoById('sql-sequel')!;
    mockParams = { id: video.id };
    const view = await wrap(<VideoLessonScreen />);
    expect(caption()).toBe(video.scenes[0].say);

    await fireEvent.press(screen.getByTestId('video-play'));
    expect(mockSpeak).toHaveBeenCalledWith(video.scenes[0].say, 'pt-BR', expect.any(Function));
    // Falando: a boca aparece (fechada entre as frases).
    expect(screen.getByTestId('mascot-mouth-X')).toBeTruthy();

    for (let i = 1; i < video.scenes.length; i++) {
      await act(async () => {
        mockEnds[i - 1]();
        jest.advanceTimersByTime(BETWEEN_BEATS_MS + 10);
      });
      expect(caption()).toBe(video.scenes[i].say);
    }
    await act(async () => {
      mockEnds[video.scenes.length - 1]();
      jest.advanceTimersByTime(BETWEEN_BEATS_MS + 10);
    });
    expect(screen.getByText('Curiosidade concluída!')).toBeTruthy();
    expect(useVideos.getState().watched[video.id]).toBeTruthy();
    expect(screen.queryByTestId('mascot-mouth-X')).toBeNull();
    // Curiosidade não tem pausas: o "Entendeu?" fica no fim.
    await fireEvent.press(screen.getByTestId('video-check-start'));
    const checks = checksOf(video.id);
    for (const check of checks) {
      await fireEvent.press(screen.getByTestId(`video-check-option-${check.correct}`));
      await fireEvent.press(screen.getByTestId('video-check-feedback-action'));
    }
    expect(screen.getByTestId('video-check-result')).toHaveTextContent(new RegExp(`Você acertou ${checks.length} de ${checks.length}`));
    view.unmount();
    jest.useRealTimers();
  });

  it('episódio (jovens): capítulos, pausas, desafio relâmpago com tempo, XP e o próximo episódio', async () => {
    jest.useFakeTimers();
    const video = videoById('python-aula')!;
    mockParams = { id: video.id };
    const xpBefore = useProgress.getState().xp;
    const view = await wrap(<VideoLessonScreen />);
    expect(screen.getByTestId('video-hello')).toHaveTextContent(/desafio relâmpago/);
    const ep = buildEpisode(video, 'teens');
    // A última pergunta do desafio relâmpago fica sem resposta: o tempo acaba.
    const pauses = ep.beats.map((b, i) => (b.kind === 'pause' ? i : -1)).filter((i) => i >= 0);
    const last = pauses[pauses.length - 1];
    await playThrough(ep, (_, i) => (i === last ? 'timeout' : 'right'));

    expect(mockSpeak).toHaveBeenCalledWith(pauseFeedback((ep.beats[last] as PauseBeat).check, 'teens', 'timeout'), 'pt-BR', expect.any(Function));
    expect(screen.getByTestId('video-end')).toHaveTextContent(/Episódio fechado!/);
    expect(useVideos.getState().watched[video.id]).toBeTruthy();
    // 4 acertos seguidos (10 + 15 + 20 + 25) e o bônus de terminar.
    expect(useProgress.getState().xp - xpBefore).toBe(FINISH_XP + 70);
    // O próximo episódio segue a ordem dos temas.
    await fireEvent.press(screen.getByTestId('video-next-lesson'));
    expect(mockRouter.replace).toHaveBeenCalledWith({ pathname: '/video/[id]', params: { id: 'python-listas' } });
    view.unmount();
    jest.useRealTimers();
  });

  it('episódio (crianças): missões valendo estrelas e confete', async () => {
    jest.useFakeTimers();
    useProfile.setState({ ageGroup: 'kids' });
    const video = videoById('sql-ordenar')!;
    mockParams = { id: video.id };
    const view = await wrap(<VideoLessonScreen />);
    const ep = buildEpisode(video, 'kids');
    expect(ep.chapters).toContain('Missão final');
    await playThrough(ep, (_, i) => (i === ep.beats.findIndex((b) => b.kind === 'pause') ? 'wrong' : 'right'));
    expect(screen.getByTestId('video-end')).toHaveTextContent(/Missão cumprida!/);
    expect(screen.getByTestId('video-end')).toHaveTextContent(/Você ganhou 2 estrelas/);
    view.unmount();
    jest.useRealTimers();
  });

  it('episódio (adultos): dica de quem trabalha com isso e o resumo para guardar', async () => {
    jest.useFakeTimers();
    useProfile.setState({ ageGroup: 'adults' });
    const video = videoById('css-grid')!;
    mockParams = { id: video.id };
    const view = await wrap(<VideoLessonScreen />);
    const ep = buildEpisode(video, 'adults');
    expect(ep.beats.some((b) => b.kind === 'pause' && b.mode === 'flash')).toBe(false);
    await playThrough(ep, () => 'right');
    expect(mockSpeak).toHaveBeenCalledWith(planOf(video.id)!.tip.say, 'pt-BR', expect.any(Function));
    expect(screen.getByTestId('video-end')).toHaveTextContent(/Resumo para guardar/);
    view.unmount();
    jest.useRealTimers();
  });

  it('pular capítulo vai para o começo do capítulo seguinte', async () => {
    const video = videoById('html-aula')!;
    mockParams = { id: video.id };
    const view = await wrap(<VideoLessonScreen />);
    await fireEvent.press(screen.getByTestId('video-next'));
    expect(screen.getByTestId('video-chapter-card')).toHaveTextContent(/O que é HTML/);
    await fireEvent.press(screen.getByTestId('video-chapter-6'));
    expect(screen.getByTestId('video-chapter-card')).toHaveTextContent(/Resumo/);
    view.unmount();
  });

  it('pausar não deixa a fala antiga avançar a aula', async () => {
    const video = videoById('python-aula')!;
    mockParams = { id: video.id };
    const view = await wrap(<VideoLessonScreen />);
    const first = buildEpisode(video, 'teens').beats[0] as Extract<Beat, { kind: 'scene' }>;
    await fireEvent.press(screen.getByTestId('video-play'));
    await fireEvent.press(screen.getByTestId('video-play')); // Pausar
    await act(async () => mockEnds[0]());
    expect(caption()).toBe(first.scene.say);
    expect(screen.getByText('Continuar')).toBeTruthy();
    view.unmount();
  });
});
