import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { databaseLevels } from '@/content/databaseLevels';
import { checkRows, toggleRow } from '@/domain/games/database';
import { useProgress } from '@/store/progress';
import { ThemeProvider } from '@/theme/ThemeProvider';

import DatabaseGame from '@/app/game/database';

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

describe('Banco de Dados (regras)', () => {
  const query = databaseLevels[0].queries[0]; // Recife: ana e carla

  it('a ordem não importa; falta e sobra são contadas à parte', () => {
    expect(checkRows(query, ['carla', 'ana']).correct).toBe(true);
    expect(checkRows(query, ['ana'])).toEqual({ correct: false, missing: ['carla'], extra: [] });
    expect(checkRows(query, ['ana', 'carla', 'davi'])).toEqual({ correct: false, missing: [], extra: ['davi'] });
  });

  it('resposta vazia: conferir sem marcar nada é o certo', () => {
    const empty = databaseLevels.flatMap((l) => l.queries).find((q) => q.rows.length === 0)!;
    expect(checkRows(empty, []).correct).toBe(true);
    expect(checkRows(empty, ['p101']).correct).toBe(false);
  });

  it('tocar de novo desmarca a linha', () => {
    expect(toggleRow(toggleRow([], 'ana'), 'ana')).toEqual([]);
  });
});

describe('Banco de Dados (tela)', () => {
  const first = databaseLevels[0];

  it('marcar as linhas certas de cada consulta conclui a fase', async () => {
    await wrap(<DatabaseGame />);
    await fireEvent.press(screen.getByTestId('db-start'));
    for (const [i, q] of first.queries.entries()) {
      expect(screen.getByTestId('db-ask')).toHaveTextContent(q.ask);
      for (const id of q.rows) await fireEvent.press(screen.getByTestId(`db-row-${id}`));
      await fireEvent.press(screen.getByTestId('db-check'));
      expect(screen.getByText(/Consulta certa!/)).toBeTruthy();
      if (i < first.queries.length - 1) await fireEvent.press(screen.getByTestId('db-feedback-action'));
    }
    expect(useProgress.getState().gameLevels.database?.[first.id]).toBeDefined();
    expect(screen.getByText('Próxima fase')).toBeTruthy();
  });

  it('errar mostra quantas linhas faltam ou sobram; no segundo erro vem a dica', async () => {
    await wrap(<DatabaseGame />);
    await fireEvent.press(screen.getByTestId('db-start'));
    await fireEvent.press(screen.getByTestId('db-row-ana'));
    await fireEvent.press(screen.getByTestId('db-row-davi'));
    await fireEvent.press(screen.getByTestId('db-check'));
    expect(screen.getByText(/Falta 1 linha/)).toBeTruthy();
    expect(screen.getByText(/Sobra 1 linha/)).toBeTruthy();
    // A linha marcada que não passa no filtro aparece como errada.
    expect(screen.getByLabelText(/nome Davi/)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('db-feedback-action'));
    await fireEvent.press(screen.getByTestId('db-check'));
    expect(screen.getByText(first.queries[0].hint)).toBeTruthy();
  });

  it('abre direto na fase pedida pelo roadmap', async () => {
    mockParams = { level: 'pedidos' };
    await wrap(<DatabaseGame />);
    expect(screen.getByText(databaseLevels[3].title)).toBeTruthy();
  });
});
