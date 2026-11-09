import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { ThemeProvider } from '@/theme/ThemeProvider';

import PlansScreen from '@/app/plans';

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
  useProfile.setState({ ageGroup: 'adults' });
  jest.clearAllMocks();
});

describe('Tela de planos', () => {
  it('mostra os quatro planos e marca o Free como plano atual', async () => {
    await wrap(<PlansScreen />);
    for (const id of ['free', 'pro', 'high', 'max']) expect(screen.getByTestId(`plan-card-${id}`)).toBeTruthy();
    expect(screen.getByText('Seu plano')).toBeTruthy();
    expect(screen.queryByTestId('plan-cta-free')).toBeNull();
  });

  it('alterna entre preço mensal e anual', async () => {
    await wrap(<PlansScreen />);
    expect(screen.getByText('R$ 14,90')).toBeTruthy();
    await fireEvent.press(screen.getByText(/Anual/));
    expect(screen.getByText('R$ 149,00')).toBeTruthy();
    expect(screen.getByText('equivale a R$ 12,42/mês')).toBeTruthy();
  });

  it('assinar explica a loja e não simula cobrança nem muda o progresso', async () => {
    const before = useProgress.getState();
    await wrap(<PlansScreen />);
    await fireEvent.press(screen.getByTestId('plan-cta-pro'));

    expect(screen.getByText('Kivo Lab Pro')).toBeTruthy();
    expect(screen.getByTestId('plans-demo-notice')).toBeTruthy();
    expect(screen.getByText(/nenhuma cobrança é feita/)).toBeTruthy();
    expect(mockRouter.push).not.toHaveBeenCalled();
    expect(useProgress.getState().xp).toBe(before.xp);
  });

  it('para crianças, avisa que só um responsável pode assinar', async () => {
    useProfile.setState({ ageGroup: 'kids' });
    await wrap(<PlansScreen />);
    expect(screen.getByText(/só podem ser feitas por um responsável/)).toBeTruthy();
  });
});
