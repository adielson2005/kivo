import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { courses } from '@/content/courses';
import { speechChunks } from '@/content/speechTexts';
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
  it('cada tecnologia é uma matéria com uma aula e curiosidades', () => {
    expect(subjects.map((s) => s.id)).toEqual(courses.map((c) => c.id));
    for (const s of subjects) {
      expect(videosOf(s.id, 'aula')).toHaveLength(1);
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
    expect(screen.getByText('O que é Python')).toBeTruthy();
    expect(screen.getByText('O nome não vem da cobra')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('subject-video-python-aula'));
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/video/[id]', params: { id: 'python-aula' } });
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
