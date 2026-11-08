import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { algorithmLevels } from '@/content/algorithmLevels';
import { bugHuntLevels } from '@/content/bugHuntLevels';
import { useProgress } from '@/store/progress';
import { ThemeProvider } from '@/theme/ThemeProvider';

import AlgorithmGame from '@/app/game/algorithm';
import BugHuntGame from '@/app/game/bug-hunt';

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

describe('Organize o Algoritmo (tela)', () => {
  const cafe = algorithmLevels[0];

  it('montar a sequência certa conclui a fase e registra XP', async () => {
    await wrap(<AlgorithmGame />);
    await fireEvent.press(screen.getByTestId('algo-start'));
    for (const id of cafe.solution) await fireEvent.press(screen.getByTestId(`block-${id}`));
    await fireEvent.press(screen.getByTestId('algo-check'));

    expect(screen.getByText(/Algoritmo correto/)).toBeTruthy();
    expect(useProgress.getState().gameLevels.algorithm?.cafe).toBeDefined();
    expect(useProgress.getState().xp).toBeGreaterThan(0);
  });

  it('ordem errada mostra a explicação e permite ajustar', async () => {
    await wrap(<AlgorithmGame />);
    await fireEvent.press(screen.getByTestId('algo-start'));
    for (const id of ['xicara', 'po', 'despejar', 'ferver', 'servir']) await fireEvent.press(screen.getByTestId(`block-${id}`));
    await fireEvent.press(screen.getByTestId('algo-check'));

    expect(screen.getByText(/água precisa estar quente/)).toBeTruthy();
    expect(useProgress.getState().gameLevels.algorithm).toBeUndefined();

    await fireEvent.press(screen.getByTestId('algo-feedback-action'));
    // Tocar numa posição devolve o bloco ao conjunto disponível.
    await fireEvent.press(screen.getByTestId('slot-2'));
    expect(screen.getByTestId('block-despejar')).toBeTruthy();
  });

  it('o botão Verificar só habilita com todas as posições preenchidas', async () => {
    await wrap(<AlgorithmGame />);
    await fireEvent.press(screen.getByTestId('algo-start'));
    await fireEvent.press(screen.getByTestId('block-xicara'));
    expect(screen.getByTestId('algo-check')).toBeDisabled();
  });
});

describe('Encontre o Erro (tela)', () => {
  const first = bugHuntLevels[0];
  const correctFix = first.fixes.find((f) => f.correct)!;
  const wrongFix = first.fixes.find((f) => !f.correct)!;

  it('linha errada dá dica; linha certa leva às correções', async () => {
    await wrap(<BugHuntGame />);
    await fireEvent.press(screen.getByTestId('bug-start'));
    await fireEvent.press(screen.getByTestId('code-line-0'));
    expect(screen.getByText(first.hints[0])).toBeTruthy();

    await fireEvent.press(screen.getByTestId('bug-hint-action'));
    await fireEvent.press(screen.getByTestId(`code-line-${first.bugLine}`));
    expect(screen.getByText(/Qual correção resolve/)).toBeTruthy();
  });

  it('correção errada explica o motivo; a certa resolve e registra a fase', async () => {
    await wrap(<BugHuntGame />);
    await fireEvent.press(screen.getByTestId('bug-start'));
    await fireEvent.press(screen.getByTestId(`code-line-${first.bugLine}`));

    await fireEvent.press(screen.getByTestId(`fix-${wrongFix.id}`));
    await fireEvent.press(screen.getByTestId('bug-apply'));
    expect(screen.getByText(wrongFix.why)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('bug-fix-feedback-action'));
    await fireEvent.press(screen.getByTestId(`fix-${correctFix.id}`));
    await fireEvent.press(screen.getByTestId('bug-apply'));

    expect(screen.getByText(/Bug corrigido/)).toBeTruthy();
    const record = useProgress.getState().gameLevels['bug-hunt']?.[first.id];
    expect(record?.mistakes).toBe(1);
  });
});
