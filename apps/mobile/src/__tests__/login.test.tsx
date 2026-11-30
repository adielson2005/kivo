import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { TERMS_VERSION } from '@/content/legal';
import { setApiUrl } from '@/services/config';
import { forgetAccountProgress } from '@/services/sync';
import { tokens } from '@/services/tokens';
import { useConsent } from '@/store/consent';
import { useProfile } from '@/store/profile';
import { useSession } from '@/store/session';
import { createFakeApi, type FakeApi } from '@/testing/fakeApi';
import { ThemeProvider } from '@/theme/ThemeProvider';

import LoginScreen from '@/app/login';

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

const wrap = () => render(<ThemeProvider><LoginScreen /></ThemeProvider>);
const line = () => screen.getByTestId('login-mascot-line');
/** Avança os relógios (latência simulada + comemoração) e deixa as promessas resolverem. */
const advance = async (ms: number) => {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
};

beforeEach(() => {
  jest.useFakeTimers();
  useSession.setState({ session: null });
  useProfile.getState().reset();
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('Tela de entrada', () => {
  it('o mascote acena e a entrada mantém a jornada em destaque sem avisos técnicos', async () => {
    await wrap();
    expect(line()).toHaveTextContent('Oi! Que bom te ver por aqui.');
    expect(screen.getByText('Bem-vindo de volta')).toBeTruthy();
    expect(screen.queryByTestId('login-prototype-notice')).toBeNull();
    expect(screen.queryByTestId('login-secure-notice')).toBeNull();
    expect(screen.queryByText(/Sem conta, seu progresso fica salvo neste aparelho/)).toBeNull();
  });

  it('erros aparecem no campo e o mascote ajuda', async () => {
    await wrap();
    await fireEvent.press(screen.getByTestId('login-submit'));
    expect(screen.getByText('Digite seu e-mail.')).toBeTruthy();
    expect(screen.getByText('Digite sua senha.')).toBeTruthy();
    expect(line()).toHaveTextContent('Quase! Digite seu e-mail.');

    // Ao corrigir o campo, o erro some.
    await fireEvent.changeText(screen.getByTestId('login-email'), 'ana@gmail.com');
    expect(screen.queryByText('Digite seu e-mail.')).toBeNull();
  });

  it('na senha o mascote tampa os olhos; com a senha visível, espia e alerta', async () => {
    await wrap();
    await fireEvent(screen.getByTestId('login-password'), 'focus');
    expect(line()).toHaveTextContent('Pode digitar, eu não estou olhando!');
    expect(screen.getByLabelText(/Mascote da Kivo Lab: Pode digitar/)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('login-toggle-password'));
    expect(line()).toHaveTextContent(/Senha à mostra!/);
    expect(screen.getByLabelText('Ocultar senha')).toBeTruthy();
  });

  it('entrar comemora, cria a sessão (sem guardar a senha) e segue para o onboarding', async () => {
    await wrap();
    await fireEvent.changeText(screen.getByTestId('login-email'), 'Ana.Souza@Gmail.com ');
    await fireEvent.changeText(screen.getByTestId('login-password'), 'qualquer-senha');
    await fireEvent.press(screen.getByTestId('login-submit'));
    expect(line()).toHaveTextContent('Conferindo…');

    await advance(800);
    expect(line()).toHaveTextContent('Tudo certo, Ana! Vamos nessa.');
    await advance(1200);

    const session = useSession.getState().session;
    expect(session).toMatchObject({ kind: 'account', email: 'ana.souza@gmail.com', name: 'Ana', local: true });
    expect(JSON.stringify(session)).not.toContain('qualquer-senha');
    expect(useProfile.getState().nickname).toBe('Ana');
    expect(mockRouter.replace).toHaveBeenCalledWith('/onboarding');
  });

  it('criar conta mostra a força da senha e recusa senha fraca', async () => {
    await wrap();
    await fireEvent.press(screen.getByText('Criar conta'));
    await fireEvent.changeText(screen.getByTestId('login-name'), 'Bia');
    await fireEvent.changeText(screen.getByTestId('login-email'), 'bia@gmail.com');
    await fireEvent.changeText(screen.getByTestId('login-password'), 'abc');
    expect(screen.getByTestId('password-meter')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('login-submit'));
    expect(screen.getByText('Use pelo menos 8 caracteres.')).toBeTruthy();
    expect(useSession.getState().session).toBeNull();
  });

  it('o cadastro só segue com a caixinha dos Termos e da Política marcada', async () => {
    await wrap();
    expect(screen.queryByText(/Fundamentos grátis para sempre/)).toBeNull();
    await fireEvent.press(screen.getByText('Criar conta'));
    await fireEvent.changeText(screen.getByTestId('login-name'), 'Bia');
    await fireEvent.changeText(screen.getByTestId('login-email'), 'bia@gmail.com');
    await fireEvent.changeText(screen.getByTestId('login-password'), 'segredo123');

    await fireEvent.press(screen.getByTestId('login-submit'));
    expect(screen.getByTestId('login-terms-error')).toHaveTextContent(/Termos de Uso e a Política de Privacidade/);
    expect(useSession.getState().session).toBeNull();

    // Os links abrem os documentos.
    await fireEvent.press(screen.getByTestId('login-privacy-link'));
    expect(mockRouter.push).toHaveBeenCalledWith('/legal/privacy');

    await fireEvent.press(screen.getByTestId('login-terms'));
    expect(screen.queryByTestId('login-terms-error')).toBeNull();
    await fireEvent.press(screen.getByTestId('login-submit'));
    await advance(800);
    await advance(1200);
    expect(useSession.getState().session).toMatchObject({ kind: 'account', name: 'Bia', local: true });
    expect(useConsent.getState().termsVersion).toBe(TERMS_VERSION);
  });

  it('dá para explorar sem conta', async () => {
    await wrap();
    await fireEvent.press(screen.getByTestId('login-guest'));
    expect(useSession.getState().session).toMatchObject({ kind: 'guest' });
    expect(mockRouter.replace).toHaveBeenCalledWith('/onboarding');
  });

  it('o e-mail certo ganha um "certinho"', async () => {
    await wrap();
    expect(screen.queryByLabelText('E-mail: tudo certo')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('login-email'), 'ana@');
    expect(screen.queryByLabelText('E-mail: tudo certo')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('login-email'), 'ana@gmail.com');
    expect(screen.getByLabelText('E-mail: tudo certo')).toBeTruthy();
  });

  it('"esqueci minha senha" explica que nenhum e-mail é enviado no protótipo', async () => {
    await wrap();
    await fireEvent.press(screen.getByText('Esqueci minha senha'));
    await fireEvent.changeText(screen.getByTestId('reset-email'), 'ana@gmail.com');
    await fireEvent.press(screen.getByTestId('reset-send'));
    await advance(800);
    expect(screen.getByTestId('reset-done')).toHaveTextContent(/nenhum e-mail é enviado/);
  });
});

describe('Tela de entrada com a API', () => {
  const realFetch = globalThis.fetch;
  let api: FakeApi;

  /** Deixa as chamadas à API (promessas) terminarem. */
  const settle = () =>
    act(async () => {
      await Promise.resolve();
    });

  beforeEach(async () => {
    api = createFakeApi();
    globalThis.fetch = api.handle;
    setApiUrl('http://api.test');
    forgetAccountProgress();
    useSession.setState({ session: null, notice: null });
    await tokens.clear();
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
    setApiUrl(null);
    forgetAccountProgress();
  });

  it('não mostra avisos técnicos, e a senha errada aparece para a pessoa', async () => {
    await wrap();
    expect(screen.queryByTestId('login-secure-notice')).toBeNull();
    expect(screen.queryByTestId('login-prototype-notice')).toBeNull();

    await fireEvent.changeText(screen.getByTestId('login-email'), 'ana@exemplo.com');
    await fireEvent.changeText(screen.getByTestId('login-password'), 'segredo123');
    await fireEvent.press(screen.getByTestId('login-submit'));
    for (let i = 0; i < 5; i++) await settle();

    expect(screen.getByTestId('login-form-error')).toHaveTextContent('E-mail ou senha incorretos.');
    expect(line()).toHaveTextContent('Quase! E-mail ou senha incorretos.');
    expect(useSession.getState().session).toBeNull();

    // Ao corrigir, o erro some.
    await fireEvent.changeText(screen.getByTestId('login-password'), 'segredo1234');
    expect(screen.queryByTestId('login-form-error')).toBeNull();
  });

  it('quando a API pede captcha, no celular avisa para esperar ou usar o site (sem travar o botão)', async () => {
    api.seed({ id: 'u-ana', name: 'Ana', email: 'ana@exemplo.com', password: 'segredo123' });
    api.setCaptcha('site-key-teste');
    await wrap();
    await fireEvent.changeText(screen.getByTestId('login-email'), 'ana@exemplo.com');
    await fireEvent.changeText(screen.getByTestId('login-password'), 'segredo123');
    await fireEvent.press(screen.getByTestId('login-submit'));
    for (let i = 0; i < 5; i++) await settle();

    expect(screen.getByTestId('login-captcha')).toHaveTextContent(/espere alguns minutos/);
    expect(screen.queryByTestId('login-form-error')).toBeNull();
    expect(useSession.getState().session).toBeNull();

    // Passada a desconfiança, o mesmo botão entra.
    api.setCaptcha(null);
    await fireEvent.press(screen.getByTestId('login-submit'));
    for (let i = 0; i < 10; i++) await settle();
    await advance(1200);
    expect(useSession.getState().session).toMatchObject({ kind: 'account', userId: 'u-ana' });
  });

  it('entra com a conta do servidor e mostra o aviso de sessão encerrada antes', async () => {
    api.seed({ id: 'u-ana', name: 'Ana', email: 'ana@exemplo.com', password: 'segredo123' });
    useSession.setState({ notice: 'Sua sessão terminou. Entre de novo.' });
    await wrap();
    expect(screen.getByTestId('login-session-notice')).toHaveTextContent('Sua sessão terminou. Entre de novo.');

    await fireEvent.changeText(screen.getByTestId('login-email'), 'Ana@Exemplo.com');
    await fireEvent.changeText(screen.getByTestId('login-password'), 'segredo123');
    await fireEvent.press(screen.getByTestId('login-submit'));
    expect(screen.queryByTestId('login-session-notice')).toBeNull();
    for (let i = 0; i < 10; i++) await settle();
    await advance(1200);

    const session = useSession.getState().session;
    expect(session).toMatchObject({ kind: 'account', local: false, userId: 'u-ana', email: 'ana@exemplo.com' });
    expect(JSON.stringify(session)).not.toContain('segredo123');
    expect(mockRouter.replace).toHaveBeenCalledWith('/onboarding');
  });
});
