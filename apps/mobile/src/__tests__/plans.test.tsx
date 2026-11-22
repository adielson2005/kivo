import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useProfile } from '@/store/profile';
import { useProgress } from '@/store/progress';
import { ThemeProvider } from '@/theme/ThemeProvider';

import PlansScreen from '@/app/plans';
import { billing } from '@/services/billing';
import { setPaidPlansOpen } from '@/services/config';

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
  // Os testes de compra rodam com os planos pagos abertos; o estado fechado tem o próprio bloco.
  setPaidPlansOpen(true);
  jest.clearAllMocks();
});

afterAll(() => setPaidPlansOpen(false));

describe('Planos pagos fechados (padrão por enquanto)', () => {
  beforeEach(() => setPaidPlansOpen(false));

  it('mostra só o plano Free, sem botão de assinar', async () => {
    await wrap(<PlansScreen />);
    expect(screen.getByTestId('plan-card-free')).toBeTruthy();
    for (const id of ['pro', 'high', 'max']) expect(screen.queryByTestId(`plan-card-${id}`)).toBeNull();
    expect(screen.queryByTestId(/^plan-cta-/)).toBeNull();
    expect(screen.getByTestId('plans-locked')).toBeTruthy();
  });

  it('o serviço não abre checkout com os planos fechados', async () => {
    const out = await billing.checkout('pro-anual');
    expect(out.ok).toBe(false);
  });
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

describe('Assinar de verdade (Mercado Pago)', () => {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const { createFakeApi } = require('@/testing/fakeApi') as typeof import('@/testing/fakeApi');
  const { setApiUrl } = require('@/services/config') as typeof import('@/services/config');
  const { auth } = require('@/services/auth') as typeof import('@/services/auth');
  const { useSession } = require('@/store/session') as typeof import('@/store/session');
  const { Linking } = require('react-native') as typeof import('react-native');
  /* eslint-enable @typescript-eslint/no-require-imports */
  const realFetch = globalThis.fetch;
  let api: ReturnType<typeof createFakeApi>;

  beforeEach(async () => {
    api = createFakeApi();
    globalThis.fetch = api.handle;
    setApiUrl('http://api.test');
    const r = await auth.signUp({ name: 'Ana', email: 'ana@exemplo.com', password: 'segredo123', acceptTerms: true });
    if (!r.ok) throw new Error('não criou');
    useSession.getState().start(r.session);
    api.accounts.get('ana@exemplo.com')!.ageGroup = 'adults';
    useProfile.setState({ ageGroup: 'adults' });
  });

  afterAll(() => {
    globalThis.fetch = realFetch;
    setApiUrl(null);
  });

  it('mostra as ofertas do servidor e manda só o id da oferta para o checkout', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await wrap(<PlansScreen />);
    await fireEvent.press(await screen.findByTestId('plan-cta-pro'));
    expect(await screen.findByTestId('plans-offer-pro-pix-1m')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('plans-offer-pro-anual'));
    await fireEvent.press(screen.getByTestId('plans-checkout'));
    await screen.findByTestId('plans-checkout');
    const sent = api.calls.find((c) => c.path === '/api/v1/billing/checkout');
    expect(sent?.body).toEqual({ offer_id: 'pro-anual' });
    expect(open).toHaveBeenCalledWith('https://mp.test/checkout/pro-anual');
  });

  it('menor de idade não vê o botão de pagamento', async () => {
    useProfile.setState({ ageGroup: 'teens' });
    await wrap(<PlansScreen />);
    await fireEvent.press(await screen.findByTestId('plan-cta-pro'));
    expect(screen.queryByTestId('plans-checkout')).toBeNull();
    expect(screen.getByText(/só podem ser feitas por um responsável/)).toBeTruthy();
  });

  it('sem credenciais no servidor, avisa e não cobra nada', async () => {
    api.setBilling(false);
    await wrap(<PlansScreen />);
    await fireEvent.press(await screen.findByTestId('plan-cta-pro'));
    expect(await screen.findByTestId('plans-demo-notice')).toBeTruthy();
    expect(screen.queryByTestId('plans-checkout')).toBeNull();
    expect(api.calls.some((c) => c.path === '/api/v1/billing/checkout')).toBe(false);
  });
});
