import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Speech from 'expo-speech';
import type { ReactNode } from 'react';

import { usePreferences } from '@/store/preferences';
import { useProgress } from '@/store/progress';
import { ThemeProvider } from '@/theme/ThemeProvider';

import LessonScreen from '@/app/lesson/[id]';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true };
let mockParams: Record<string, string> = {};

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
const next = () => fireEvent.press(screen.getByTestId('lesson-continue'));

beforeEach(() => {
  useProgress.getState().reset();
  usePreferences.setState({ readingScale: 1, easyReading: false });
  jest.clearAllMocks();
});

describe('Aula guiada pelo mascote', () => {
  beforeEach(() => {
    mockParams = { id: 'algoritmos' };
  });

  it('abre com o mascote e mostra as ferramentas de apoio', async () => {
    await wrap(<LessonScreen />);
    expect(screen.getByTestId('lesson-mascot-intro')).toBeTruthy();
    expect(screen.getByTestId('lesson-tools')).toHaveTextContent(/pedir dica/);
    expect(screen.getByTestId('lesson-tools')).toHaveTextContent(/outro jeito de explicar/);
  });

  it('explica de outro jeito e deixa voltar uma etapa', async () => {
    await wrap(<LessonScreen />);
    await next();
    expect(screen.getByTestId('lesson-guide')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('lesson-analogy'));
    expect(screen.getByTestId('lesson-analogy-text')).toBeTruthy();
    expect(screen.getByText(/receita de bolo/)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('lesson-back'));
    expect(screen.getByTestId('lesson-step-intro')).toBeTruthy();
  });

  it('lê a etapa em voz alta', async () => {
    await wrap(<LessonScreen />);
    await next();
    await fireEvent.press(screen.getByTestId('lesson-listen'));
    // Sempre a mesma voz do português, a do aparelho que não depende da internet.
    await waitFor(() =>
      expect(Speech.speak).toHaveBeenCalledWith(
        expect.stringContaining('Algoritmo é uma receita de passos'),
        expect.objectContaining({ language: 'pt-BR', voice: 'pt-br-x-afs-local' }),
      ),
    );
  });

  it('dá dica antes de responder e tira do caminho a alternativa já tentada', async () => {
    await wrap(<LessonScreen />);
    for (let i = 0; i < 5; i++) await next();
    expect(screen.getByTestId('lesson-step-choice')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('lesson-hint-button'));
    expect(screen.getByTestId('lesson-hint')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('choice-a'));
    await fireEvent.press(screen.getByTestId('lesson-check'));
    expect(screen.getByText(/Ele não corrige/)).toBeTruthy();

    await fireEvent.press(screen.getByText('Tentar de novo'));
    expect(screen.getByTestId('choice-a')).toBeDisabled();
    expect(screen.getByText('Você já tentou esta')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('choice-b'));
    await fireEvent.press(screen.getByTestId('lesson-check'));
    expect(screen.getByText('Isso mesmo!')).toBeTruthy();
  });
});

describe('Provas', () => {
  beforeEach(() => {
    mockParams = { id: 'prova-algoritmos' };
  });

  it('não têm dica (mesmas condições para todos) e não têm tempo', async () => {
    await wrap(<LessonScreen />);
    expect(screen.getAllByText('Sem limite de tempo').length).toBeGreaterThan(0);
    await next();
    expect(screen.queryByTestId('lesson-hint-button')).toBeNull();
  });

  it('reprovar mostra quantos acertos faltam e deixa refazer', async () => {
    await wrap(<LessonScreen />);
    await next();
    // Responde tudo errado.
    await fireEvent.press(screen.getByTestId('choice-a'));
    await fireEvent.press(screen.getByTestId('lesson-check'));
    await fireEvent.press(screen.getByTestId('lesson-feedback-action'));
    // Questão 2: ordenar — monta na ordem em que os blocos aparecem (errada).
    for (const id of ['enxaguar', 'pegar', 'escovar', 'pasta']) await fireEvent.press(screen.getByTestId(`block-${id}`));
    await fireEvent.press(screen.getByTestId('lesson-check'));
    await fireEvent.press(screen.getByTestId('lesson-feedback-action'));
    await fireEvent.press(screen.getByTestId('tf-true'));
    await fireEvent.press(screen.getByTestId('lesson-check'));
    await fireEvent.press(screen.getByTestId('lesson-feedback-action'));
    await fireEvent.press(screen.getByTestId('choice-b'));
    await fireEvent.press(screen.getByTestId('lesson-check'));
    await fireEvent.press(screen.getByTestId('lesson-feedback-action'));
    await fireEvent.press(screen.getByTestId('choice-a'));
    await fireEvent.press(screen.getByTestId('lesson-check'));
    await fireEvent.press(screen.getByTestId('lesson-feedback-action'));
    await fireEvent.press(screen.getByTestId('tf-false'));
    await fireEvent.press(screen.getByTestId('lesson-check'));
    await fireEvent.press(screen.getByTestId('lesson-feedback-action'));
    await fireEvent.press(screen.getByTestId('lesson-finish'));

    expect(screen.getByText('Quase lá')).toBeTruthy();
    expect(screen.getByText(/Para passar, são 4/)).toBeTruthy();
    expect(screen.getByText('Refazer a prova')).toBeTruthy();
    expect(useProgress.getState().completedLessons['prova-algoritmos']).toBeUndefined();
  });
});
