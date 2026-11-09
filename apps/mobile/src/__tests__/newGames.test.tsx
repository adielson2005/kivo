import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { completeCodeLevels } from '@/content/completeCodeLevels';
import { lightningRounds } from '@/content/lightningRounds';
import { memoryLevels } from '@/content/memoryLevels';
import { SECONDS_PER_QUESTION } from '@/domain/games/lightning';
import { useProgress } from '@/store/progress';
import { ThemeProvider } from '@/theme/ThemeProvider';

import CompleteCodeGame from '@/app/game/complete-code';
import LightningGame from '@/app/game/lightning';
import MemoryGame from '@/app/game/memory';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true };

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({}),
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
  useProgress.getState().reset();
  jest.clearAllMocks();
});

describe('Complete o Código (tela)', () => {
  const first = completeCodeLevels[0];

  it('preencher as lacunas certas conclui a fase', async () => {
    await wrap(<CompleteCodeGame />);
    await fireEvent.press(screen.getByTestId('cc-start'));
    for (const piece of first.answers) await fireEvent.press(screen.getByTestId(`cc-piece-${piece}`));
    await fireEvent.press(screen.getByTestId('cc-check'));

    expect(screen.getByText(/Funcionou!/)).toBeTruthy();
    expect(useProgress.getState().gameLevels['complete-code']?.[first.id]).toBeDefined();
  });

  it('ao errar, mantém as lacunas certas e esvazia só as erradas', async () => {
    await wrap(<CompleteCodeGame />);
    await fireEvent.press(screen.getByTestId('cc-start'));
    await fireEvent.press(screen.getByTestId('cc-piece-Olá!')); // sem aspas: errado
    await fireEvent.press(screen.getByTestId('cc-piece-print'));
    await fireEvent.press(screen.getByTestId('cc-check'));
    expect(screen.getByText(/Quase!/)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('cc-feedback-action'));
    expect(screen.getByLabelText('Lacuna 1, vazia')).toBeTruthy();
    expect(screen.getByLabelText('Lacuna 2: print. Toque para tirar.')).toBeTruthy();
  });
});

describe('Memória Tecnológica (tela)', () => {
  const first = memoryLevels[0];

  it('erro dá dica do dicionário; ligar todos os pares conclui a fase', async () => {
    await wrap(<MemoryGame />);
    await fireEvent.press(screen.getByTestId('mem-start'));

    await fireEvent.press(screen.getByTestId('mem-term-hardware'));
    await fireEvent.press(screen.getByTestId('mem-meaning-software'));
    expect(screen.getByText(/Não combina/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('mem-meaning-software'));
    expect(screen.getByText(/Dica sobre/)).toBeTruthy();

    for (const p of first.pairs) {
      await fireEvent.press(screen.getByTestId(`mem-term-${p.id}`));
      await fireEvent.press(screen.getByTestId(`mem-meaning-${p.id}`));
    }
    expect(screen.getByText(/Todas ligadas!/)).toBeTruthy();
    expect(useProgress.getState().gameLevels.memory?.[first.id]?.mistakes).toBe(2);
  });

  it('pede para escolher a palavra antes do significado', async () => {
    await wrap(<MemoryGame />);
    await fireEvent.press(screen.getByTestId('mem-start'));
    await fireEvent.press(screen.getByTestId('mem-meaning-cpu'));
    expect(screen.getByText(/Primeiro escolha uma/)).toBeTruthy();
  });
});

describe('Desafio Relâmpago (tela)', () => {
  const round = lightningRounds[0];

  it('sem tempo por padrão; rodada perfeita é registrada', async () => {
    await wrap(<LightningGame />);
    expect(screen.getByTestId('lt-timed').props.value).toBe(false);
    await fireEvent.press(screen.getByTestId('lt-start'));
    for (const q of round.questions) {
      await fireEvent.press(screen.getByTestId(`lt-option-${q.correct}`));
      await fireEvent.press(screen.getByTestId('lt-feedback-action'));
    }
    expect(screen.getByText('Perfeito!')).toBeTruthy();
    expect(useProgress.getState().gameLevels.lightning?.[round.id]).toBeDefined();
  });

  it('com tempo ligado, o tempo acabando mostra a explicação sem punir', async () => {
    jest.useFakeTimers();
    try {
      await wrap(<LightningGame />);
      await fireEvent(screen.getByTestId('lt-timed'), 'valueChange', true);
      await fireEvent.press(screen.getByTestId('lt-start'));
      await act(async () => {
        jest.advanceTimersByTime((SECONDS_PER_QUESTION + 1) * 1000);
      });
      expect(screen.getByText(/O tempo acabou/)).toBeTruthy();
      expect(screen.getByText(round.questions[0].explanation, { exact: false })).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });
});
