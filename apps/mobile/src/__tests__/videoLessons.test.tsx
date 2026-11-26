import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { courses } from '@/content/courses';
import { speechChunks } from '@/content/speechTexts';
import { checksOf } from '@/content/videoChecks';
import { subjects, videoById, videoLessons, videosOf } from '@/content/videoLessons';
import { serverChunks } from '@/lib/voices';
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

beforeEach(() => {
  useVideos.getState().reset();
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

  it('o mascote fala cena por cena, com legenda, e marca a aula como assistida', async () => {
    jest.useFakeTimers();
    const video = videoById('sql-sequel')!;
    mockParams = { id: video.id };
    const view = await wrap(<VideoLessonScreen />);
    expect(screen.getByTestId('video-caption')).toHaveTextContent(video.scenes[0].say);

    await fireEvent.press(screen.getByTestId('video-play'));
    expect(mockSpeak).toHaveBeenCalledWith(video.scenes[0].say, 'pt-BR', expect.any(Function));
    // Falando: a boca aparece (fechada entre as frases).
    expect(screen.getByTestId('mascot-mouth-X')).toBeTruthy();

    for (let i = 1; i < video.scenes.length; i++) {
      await act(async () => {
        mockEnds[i - 1]();
        jest.advanceTimersByTime(500);
      });
      expect(screen.getByTestId('video-caption')).toHaveTextContent(video.scenes[i].say);
    }
    await act(async () => mockEnds[video.scenes.length - 1]());
    expect(screen.getByText('Aula concluída!')).toBeTruthy();
    expect(useVideos.getState().watched[video.id]).toBeTruthy();
    expect(screen.queryByTestId('mascot-mouth-X')).toBeNull();
    view.unmount();
    jest.useRealTimers();
  });

  it('no fim de uma aula, o botão leva à aula seguinte da matéria', async () => {
    jest.useFakeTimers();
    const video = videoById('sql-ordenar')!;
    mockParams = { id: video.id };
    const view = await wrap(<VideoLessonScreen />);
    await fireEvent.press(screen.getByTestId('video-play'));
    for (let i = 1; i < video.scenes.length; i++) {
      await act(async () => {
        mockEnds[i - 1]();
        jest.advanceTimersByTime(500);
      });
    }
    await act(async () => mockEnds[video.scenes.length - 1]());
    await fireEvent.press(screen.getByTestId('video-next-lesson'));
    expect(mockRouter.replace).toHaveBeenCalledWith({ pathname: '/video/[id]', params: { id: 'sql-contar' } });
    view.unmount();
    jest.useRealTimers();
  });

  it('no fim da aula, o "Entendeu?" pergunta sobre ela e conta os acertos', async () => {
    jest.useFakeTimers();
    const video = videoById('sql-ordenar')!;
    mockParams = { id: video.id };
    const view = await wrap(<VideoLessonScreen />);
    expect(screen.getByTestId('video-hello')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('video-play'));
    for (let i = 1; i < video.scenes.length; i++) {
      await act(async () => {
        mockEnds[i - 1]();
        jest.advanceTimersByTime(500);
      });
    }
    await act(async () => mockEnds[video.scenes.length - 1]());
    await fireEvent.press(screen.getByTestId('video-check-start'));
    const checks = checksOf(video.id);
    await fireEvent.press(screen.getByTestId(`video-check-option-${checks[0].options.find((o) => o.id !== checks[0].correct)!.id}`));
    await fireEvent.press(screen.getByTestId('video-check-feedback-action'));
    for (const check of checks.slice(1)) {
      await fireEvent.press(screen.getByTestId(`video-check-option-${check.correct}`));
      await fireEvent.press(screen.getByTestId('video-check-feedback-action'));
    }
    expect(screen.getByTestId('video-check-result')).toHaveTextContent(/Você acertou 2 de 3/);
    view.unmount();
    jest.useRealTimers();
  });

  it('pausar não deixa a fala antiga avançar a aula', async () => {
    const video = videoById('python-aula')!;
    mockParams = { id: video.id };
    const view = await wrap(<VideoLessonScreen />);
    await fireEvent.press(screen.getByTestId('video-play'));
    await fireEvent.press(screen.getByTestId('video-play')); // Pausar
    await act(async () => mockEnds[0]());
    expect(screen.getByTestId('video-caption')).toHaveTextContent(video.scenes[0].say);
    expect(screen.getByText('Continuar')).toBeTruthy();
    view.unmount();
  });
});
