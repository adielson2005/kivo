import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { binaryLevels } from '@/content/binaryLevels';
import { games } from '@/content/games';
import { traceLevels } from '@/content/traceLevels';
import { bitsFor, placeValues } from '@/domain/games/binary';
import { __setHolidaySeason } from '@/lib/season';
import { useProgress } from '@/store/progress';
import { ThemeProvider } from '@/theme/ThemeProvider';

import BinaryGame from '@/app/game/binary';
import TraceGame from '@/app/game/trace';
import GamesScreen from '@/app/games';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true };
let mockParams: { level?: string } = {};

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

beforeEach(() => {
  useProgress.getState().reset();
  mockParams = {};
  jest.clearAllMocks();
});

describe('tela Jogos', () => {
  const available = games.filter((g) => g.status === 'available');

  it('mostra todos os jogos jogáveis e o total de fases', async () => {
    await wrap(<GamesScreen />);
    for (const g of available) expect(screen.getByTestId(`game-tile-${g.id}`)).toBeTruthy();
    expect(screen.getByTestId('games-progress')).toHaveTextContent(/^0 de \d+ fases$/);
    // Todos os jogos do catálogo já são jogáveis: não sobra "Em breve".
    expect(games.every((g) => g.status === 'available')).toBe(true);
    expect(screen.queryAllByText('Em breve')).toHaveLength(0);
  });

  it('o filtro deixa só os jogos daquele tipo', async () => {
    await wrap(<GamesScreen />);
    await fireEvent.press(screen.getByText('Sistemas'));
    expect(screen.getByTestId('game-tile-binary')).toBeTruthy();
    expect(screen.getByTestId('game-tile-database')).toBeTruthy();
    expect(screen.queryByTestId('game-tile-algorithm')).toBeNull();
    expect(screen.queryAllByText('Em breve')).toHaveLength(0);
  });

  it('tocar num jogo abre a rota dele', async () => {
    await wrap(<GamesScreen />);
    await fireEvent.press(screen.getByTestId('game-tile-trace'));
    expect(mockRouter.push).toHaveBeenCalledWith('/game/trace');
  });

  it('na temporada, mostra o banner, a seção e os jogos de Natal', async () => {
    await wrap(<GamesScreen />);
    expect(screen.getByTestId('natal-banner')).toBeTruthy();
    expect(screen.getByTestId('games-natal')).toBeTruthy();
    expect(screen.getByText('Natal')).toBeTruthy(); // chip do filtro
    expect(screen.getByTestId('game-tile-natal-treno')).toBeTruthy();
  });

  it('fora da temporada, o Natal some (seção, filtro e jogos); os comuns ficam', async () => {
    __setHolidaySeason(false);
    try {
      await wrap(<GamesScreen />);
      expect(screen.queryByTestId('natal-banner')).toBeNull();
      expect(screen.queryByTestId('games-natal')).toBeNull();
      expect(screen.queryByText('Natal')).toBeNull();
      expect(screen.queryByTestId('game-tile-natal-treno')).toBeNull();
      expect(screen.getByTestId('game-tile-trace')).toBeTruthy();
    } finally {
      __setHolidaySeason(true);
    }
  });
});

describe('Código Binário (tela)', () => {
  const first = binaryLevels[0];

  it('acender as lâmpadas certas de cada número conclui a fase', async () => {
    await wrap(<BinaryGame />);
    await fireEvent.press(screen.getByTestId('bin-start'));
    for (const [i, t] of first.targets.entries()) {
      expect(screen.getByTestId('bin-target')).toHaveTextContent(String(t.value));
      const bits = bitsFor(t.value, first.bits);
      for (const [k, place] of placeValues(first.bits).entries()) {
        if (bits[k]) await fireEvent.press(screen.getByTestId(`bin-bit-${place}`));
      }
      await fireEvent.press(screen.getByTestId('bin-check'));
      expect(screen.getByText(/Número certo!/)).toBeTruthy();
      expect(screen.getByTestId('bin-reveal')).toBeTruthy();
      if (i < first.targets.length - 1) await fireEvent.press(screen.getByTestId('bin-feedback-action'));
    }
    expect(useProgress.getState().gameLevels.binary?.[first.id]).toBeDefined();
    expect(screen.getByText('Próxima fase')).toBeTruthy();
  });

  it('errar mostra a conta formada; no segundo erro vem a dica', async () => {
    await wrap(<BinaryGame />);
    await fireEvent.press(screen.getByTestId('bin-start'));
    // Pede 2; acender o 4 forma 4.
    await fireEvent.press(screen.getByTestId('bin-bit-4'));
    await fireEvent.press(screen.getByTestId('bin-check'));
    expect(screen.getByText(/só a lâmpada 4 = 4/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('bin-feedback-action'));
    await fireEvent.press(screen.getByTestId('bin-check'));
    expect(screen.getByText(first.targets[0].hint)).toBeTruthy();
  });
});

describe('Siga a Variável (tela)', () => {
  const first = traceLevels[0];

  it('acertar cada código conclui a fase e mostra o passo a passo', async () => {
    await wrap(<TraceGame />);
    await fireEvent.press(screen.getByTestId('trace-start'));
    for (const [i, q] of first.questions.entries()) {
      await fireEvent.press(screen.getByTestId(`trace-option-${q.correct}`));
      expect(screen.getByTestId('trace-steps')).toBeTruthy();
      if (i < first.questions.length - 1) await fireEvent.press(screen.getByTestId('trace-feedback-action'));
    }
    expect(useProgress.getState().gameLevels.trace?.[first.id]).toBeDefined();
  });

  it('a opção errada fica marcada; no segundo erro vem a dica', async () => {
    await wrap(<TraceGame />);
    await fireEvent.press(screen.getByTestId('trace-start'));
    const q = first.questions[0];
    const wrong = q.options.filter((o) => o.id !== q.correct);
    await fireEvent.press(screen.getByTestId(`trace-option-${wrong[0].id}`));
    expect(screen.getByText('Não é esse o resultado')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('trace-feedback-action'));
    await fireEvent.press(screen.getByTestId(`trace-option-${wrong[1].id}`));
    expect(screen.getByText(q.hint)).toBeTruthy();
  });

  it('abre direto na fase pedida pelo roadmap', async () => {
    mockParams = { level: 'voltas' };
    await wrap(<TraceGame />);
    expect(screen.getByText(traceLevels[2].title)).toBeTruthy();
  });
});
