/**
 * CPF depois de criar a conta (uma pessoa, uma conta) e amigos: ID, busca, pedidos,
 * aceitar, perfil e bloquear — com a API falsa (testing/fakeApi).
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import DocumentScreen from '@/app/document';
import FriendsScreen from '@/app/friends';
import UserScreen from '@/app/user/[id]';
import { cpfError, formatCpf, formatPublicId, searchKind } from '@/domain/identity';
import { auth } from '@/services/auth';
import { setApiUrl } from '@/services/config';
import { friendsBlockedReason, identity } from '@/services/friends';
import { forgetAccountProgress } from '@/services/sync';
import { tokens } from '@/services/tokens';
import { useProfile } from '@/store/profile';
import { useSession } from '@/store/session';
import { createFakeApi, type FakeApi } from '@/testing/fakeApi';
import { ThemeProvider } from '@/theme/ThemeProvider';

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

const CPF = '529.982.247-25';
const realFetch = globalThis.fetch;
let api: FakeApi;

beforeEach(async () => {
  api = createFakeApi();
  globalThis.fetch = api.handle;
  setApiUrl(null);
  forgetAccountProgress();
  useProfile.getState().reset();
  useSession.setState({ session: null, notice: null });
  mockParams = {};
  mockRouter.push.mockReset();
  await tokens.clear();
});

afterAll(() => {
  globalThis.fetch = realFetch;
  setApiUrl(null);
});

async function signedIn(email = 'ana@exemplo.com', name = 'Ana') {
  setApiUrl('http://api.test');
  const result = await auth.signUp({ name, email, password: 'segredo123', acceptTerms: true });
  if (!result.ok) throw new Error('não criou');
  useSession.getState().start(result.session);
}

/** Outra pessoa no servidor, já com CPF (aparece na busca). */
function other(id: string, name: string, username: string, cpf: string) {
  api.seed({ id, name, email: `${id}@exemplo.com`, password: 'x', username, cpf, ageGroup: 'teens' });
  return api.accounts.get(`${id}@exemplo.com`)!;
}

const wrap = (ui: ReactNode) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('regras do CPF e do ID', () => {
  it('máscara, dígitos verificadores e ID legível', () => {
    expect(formatCpf('52998224725')).toBe('529.982.247-25');
    expect(formatCpf('5299')).toBe('529.9');
    expect(cpfError(CPF)).toBeNull();
    expect(cpfError('529.982.247-24')).toBe('Esse CPF não é válido. Confira os números.');
    expect(cpfError('111.111.111-11')).toBe('Esse CPF não é válido. Confira os números.');
    expect(cpfError('123')).toBe('O CPF tem 11 números.');
    expect(formatPublicId(482139075)).toBe('482 139 075');
    expect(searchKind('482 139 075')).toBe('id');
    expect(searchKind('@ana')).toBe('username');
    expect(searchKind('an')).toBe('short');
  });
});

describe('CPF depois de criar a conta', () => {
  it('a conta nasce sem CPF e o app pede; com o CPF, libera', async () => {
    await signedIn();
    expect(useProfile.getState()).toMatchObject({ documentRequired: true, documentMasked: null });
    expect(useProfile.getState().publicId).toBeGreaterThan(99_999_999);
    expect(friendsBlockedReason()).toBe('Confirme seu CPF para usar amigos.');

    expect(await identity.saveDocument(CPF)).toEqual({ ok: true });
    expect(useProfile.getState()).toMatchObject({ documentRequired: false, documentMasked: '•••.•••.•••-25' });
    expect(friendsBlockedReason()).toBeNull();
    // Só os números vão para a API; nada do CPF fica no aparelho.
    expect(JSON.stringify(useProfile.getState())).not.toContain('52998224725');
  });

  it('quem mora fora e não tem CPF pede isenção; a tela mostra o pedido enviado', async () => {
    await signedIn();
    expect(useProfile.getState().documentRequired).toBe(true);
    await wrap(<DocumentScreen />);
    expect(screen.getByTestId('document-waiver')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('document-waiver'));
    await waitFor(() => expect(useProfile.getState().documentWaiverPending).toBe(true));
    // O CPF continua sendo pedido até a equipe liberar, mas o botão vira o aviso de "pedido enviado".
    expect(useProfile.getState().documentRequired).toBe(true);
    expect(await screen.findByTestId('document-waiver-pending')).toBeTruthy();
    expect(screen.queryByTestId('document-waiver')).toBeNull();
  });

  it('CPF de outra conta: recusado, com o motivo', async () => {
    other('u-dona', 'Dona', 'dona', '52998224725');
    await signedIn();
    const result = await identity.saveDocument(CPF);
    expect(result).toMatchObject({ ok: false, code: 'document_taken' });
    expect(!result.ok && result.message).toContain('outra conta');
    expect(useProfile.getState().documentRequired).toBe(true);
  });

  it('a tela confere antes de enviar e mostra o erro da API', async () => {
    other('u-dona', 'Dona', 'dona', '52998224725');
    await signedIn();
    await wrap(<DocumentScreen />);
    await fireEvent.changeText(screen.getByTestId('document-cpf'), '52998224724');
    expect(screen.getByTestId('document-cpf').props.value).toBe('529.982.247-24');
    await fireEvent.press(screen.getByTestId('document-submit'));
    expect(screen.getByText('Esse CPF não é válido. Confira os números.')).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('document-cpf'), '52998224725');
    await fireEvent.press(screen.getByTestId('document-submit'));
    expect(await screen.findByText(/já está em outra conta/)).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('document-cpf'), '11144477735');
    await fireEvent.press(screen.getByTestId('document-submit'));
    await waitFor(() => expect(useProfile.getState().documentRequired).toBe(false));
  });

  it('crianças e visitantes não usam amigos', () => {
    useSession.getState().start({ kind: 'guest', since: '2026-12-01T00:00:00Z' });
    expect(friendsBlockedReason()).toBe('Crie uma conta para adicionar amigos.');
    useSession.getState().start({ kind: 'account', name: 'Ana', email: 'a@x.com', since: '', local: false, userId: 'u-1' });
    useProfile.getState().update({ ageGroup: 'kids' });
    expect(friendsBlockedReason()).toBe('Contas de crianças não usam amigos. É para a segurança delas.');
  });
});

describe('amigos', () => {
  async function ready() {
    await signedIn();
    await identity.saveDocument(CPF);
  }

  it('acha pelo ID, manda o pedido e mostra "pedido enviado"', async () => {
    const bia = other('u-bia', 'Bia', 'bia.dev', '11144477735');
    await ready();
    await wrap(<FriendsScreen />);
    expect(screen.getByTestId('friends-my-id')).toHaveTextContent(formatPublicId(useProfile.getState().publicId));

    await fireEvent.press(screen.getByText('Encontrar'));
    await fireEvent.changeText(screen.getByTestId('friends-query'), formatPublicId(bia.publicId));
    await fireEvent.press(screen.getByTestId('friends-search'));
    expect(await screen.findByTestId(`result-${bia.publicId}`)).toHaveTextContent(/Bia/);
    await fireEvent.press(screen.getByTestId(`add-${bia.publicId}`));
    expect(await screen.findByTestId(`cancel-${bia.publicId}`)).toBeTruthy();
    expect(api.links).toHaveLength(1);
  });

  it('busca pelo @ e avisa quando é curto ou ninguém aparece', async () => {
    other('u-bia', 'Bia', 'bia.dev', '11144477735');
    await ready();
    await wrap(<FriendsScreen />);
    await fireEvent.press(screen.getByText('Encontrar'));
    await fireEvent.changeText(screen.getByTestId('friends-query'), 'bi');
    await fireEvent.press(screen.getByTestId('friends-search'));
    expect(screen.getByTestId('friends-search-note')).toHaveTextContent(/pelo menos 3 letras/);
    await fireEvent.changeText(screen.getByTestId('friends-query'), '@zzz');
    await fireEvent.press(screen.getByTestId('friends-search'));
    expect(await screen.findByText('Ninguém encontrado. Confira o @usuário ou o ID.')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('friends-query'), '@bia');
    await fireEvent.press(screen.getByTestId('friends-search'));
    expect(await screen.findByText('Bia')).toBeTruthy();
  });

  it('pedido recebido: aceitar na aba Pedidos', async () => {
    const bia = other('u-bia', 'Bia', 'bia.dev', '11144477735');
    await ready();
    const me = api.accounts.get('ana@exemplo.com')!;
    const [low, high] = [me.id, bia.id].sort();
    api.links.push({ low, high, requester: bia.id, status: 'pending', at: '2026-12-01T10:00:00Z' });

    mockParams = { tab: 'pedidos' };
    await wrap(<FriendsScreen />);
    expect(await screen.findByTestId(`incoming-${bia.publicId}`)).toBeTruthy();
    await fireEvent.press(screen.getByTestId(`accept-${bia.publicId}`));
    await waitFor(() => expect(api.links[0].status).toBe('accepted'));
    await fireEvent.press(await screen.findByText('Amigos (1)'));
    expect(await screen.findByTestId(`friend-${bia.publicId}`)).toBeTruthy();
  });

  it('perfil de outra pessoa: adicionar, e bloquear some com ela', async () => {
    const bia = other('u-bia', 'Bia', 'bia.dev', '11144477735');
    await ready();
    mockParams = { id: String(bia.publicId) };
    await wrap(<UserScreen />);
    expect(await screen.findByTestId('user-name')).toHaveTextContent('Bia');
    expect(screen.getByText(/@bia\.dev/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('user-add'));
    expect(await screen.findByTestId('user-cancel')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('user-block'));
    await fireEvent.press(screen.getByTestId('user-confirm'));
    await waitFor(() => expect(api.blocks).toHaveLength(1));
    expect(api.links).toHaveLength(0);
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('sem CPF, a tela de amigos explica o que falta', async () => {
    await signedIn();
    await wrap(<FriendsScreen />);
    expect(screen.getByTestId('friends-blocked')).toHaveTextContent('Confirme seu CPF para usar amigos.');
  });
});
