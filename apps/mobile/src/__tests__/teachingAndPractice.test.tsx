import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { checksOf, videoChecks } from '@/content/videoChecks';
import { subjects, videoLessons, videosOf } from '@/content/videoLessons';
import { TEACHING, teachingFor } from '@/domain/teaching';
import { seeded, setRandomForTests } from '@/lib/random';
import { useProfile } from '@/store/profile';
import { ThemeProvider } from '@/theme/ThemeProvider';

import PracticeScreen from '@/app/practice/[id]';
import SubjectScreen from '@/app/subject/[id]';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true };
let mockParams: Record<string, string> = { id: 'python' };

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));

jest.mock('react-native-safe-area-context', () => {
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: ReactNode }) => children,
    useSafeAreaInsets: () => inset,
  };
});

const wrap = (ui: ReactNode) => render(<ThemeProvider>{ui}</ThemeProvider>);
const press = (id: string) => fireEvent.press(screen.getByTestId(id));

beforeEach(() => {
  mockParams = { id: 'python' };
  useProfile.setState({ ageGroup: null });
  jest.clearAllMocks();
});

describe('jeito de ensinar por idade', () => {
  it('cada idade tem o seu jeito; sem idade, o de adolescentes', () => {
    expect(teachingFor(null)).toBe(TEACHING.teens);
    expect(TEACHING.kids.analogyFirst).toBe(true);
    expect(TEACHING.kids.hintAfter).toBe(1);
    expect(TEACHING.adults.technicalOpen).toBe(true);
    expect(TEACHING.kids.videoRate).toBeLessThan(TEACHING.adults.videoRate);
    expect(TEACHING.kids.practiceSize).toBeLessThan(TEACHING.adults.practiceSize);
    expect(new Set(Object.values(TEACHING).map((t) => t.right)).size).toBe(3);
  });
});

describe('videoaulas: mais aulas e o "Entendeu?"', () => {
  it('toda matéria tem pelo menos cinco aulas, e toda videoaula tem perguntas', () => {
    for (const s of subjects) expect(videosOf(s.id, 'aula').length).toBeGreaterThanOrEqual(5);
    expect(videoLessons.length).toBeGreaterThanOrEqual(48);
    for (const v of videoLessons) expect(checksOf(v.id).length).toBeGreaterThanOrEqual(2);
    expect(Object.keys(videoChecks).every((id) => videoLessons.some((v) => v.id === id))).toBe(true);
  });

  it('cada pergunta tem a resposta certa entre as alternativas, sem repetir alternativa', () => {
    for (const q of Object.values(videoChecks).flat()) {
      expect(q.options.map((o) => o.id)).toContain(q.correct);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length);
    }
  });
});

describe('prática da matéria', () => {
  it('a matéria leva à prática', async () => {
    await wrap(<SubjectScreen />);
    await press('subject-practice');
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/practice/[id]', params: { id: 'python' } });
  });

  it('sorteia perguntas das aulas, conta os acertos e sorteia de novo', async () => {
    setRandomForTests(seeded(11));
    useProfile.setState({ ageGroup: 'kids' });
    await wrap(<PracticeScreen />);
    const pool = videosOf('python').flatMap((v) => checksOf(v.id));
    for (let i = 0; i < TEACHING.kids.practiceSize; i++) {
      const question = screen.getByTestId('practice-question').props.children as string;
      const check = pool.find((q) => q.question === question)!;
      await press(`practice-option-${check.correct}`);
      expect(screen.getByText(TEACHING.kids.right)).toBeTruthy();
      await press('practice-feedback-action');
    }
    expect(screen.getByTestId('practice-result')).toBeTruthy();
    await press('practice-again');
    expect(screen.getByTestId('practice-question')).toBeTruthy();
    setRandomForTests(null);
  });
});
