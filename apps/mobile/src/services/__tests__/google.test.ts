import { useConsent } from '@/store/consent';
import { useLibrary } from '@/store/library';
import { useProfile } from '@/store/profile';
import { useSession } from '@/store/session';
import { createFakeApi, type FakeApi } from '@/testing/fakeApi';

import { auth } from '../auth';
import { googleSignInEnabled, setApiUrl, setGoogleWebClientId } from '../config';
import { forgetAccountProgress } from '../sync';
import { tokens } from '../tokens';

/** Token falso que a API falsa entende (a de verdade confere com o Google). */
const BIA = 'google|sub-bia|bia@exemplo.com|Beatriz';
const realFetch = globalThis.fetch;
let api: FakeApi;

beforeEach(async () => {
  api = createFakeApi();
  globalThis.fetch = api.handle;
  setApiUrl('http://api.test');
  setGoogleWebClientId('web-client.apps.googleusercontent.com');
  forgetAccountProgress();
  useLibrary.getState().reset();
  useConsent.getState().reset();
  useProfile.getState().reset();
  useSession.setState({ session: null, notice: null });
  await tokens.clear();
});

afterAll(() => {
  globalThis.fetch = realFetch;
  setApiUrl(null);
  setGoogleWebClientId(null);
});

describe('entrar com Google', () => {
  it('o botão só aparece com a API e o ID do cliente configurados', () => {
    expect(googleSignInEnabled()).toBe(true);
    setGoogleWebClientId(null);
    expect(googleSignInEnabled()).toBe(false);
    setGoogleWebClientId('x');
    setApiUrl(null);
    expect(googleSignInEnabled()).toBe(false);
  });

  it('na primeira vez pede nome e Termos; depois entra direto', async () => {
    const first = await auth.signInWithGoogle(BIA);
    expect(first).toEqual({ ok: false, errors: {}, signup: { email: 'bia@exemplo.com', name: 'Beatriz' } });
    expect(api.accounts.size).toBe(0);

    // Sem marcar a caixinha, nem chega ao servidor.
    const noTerms = await auth.signInWithGoogle(BIA, { name: 'Bia', acceptTerms: false });
    expect(noTerms.ok).toBe(false);
    expect(!noTerms.ok && noTerms.errors.terms).toBeTruthy();

    const created = await auth.signInWithGoogle(BIA, { name: 'Bia', acceptTerms: true });
    expect(created).toMatchObject({ ok: true, session: { kind: 'account', name: 'Bia', email: 'bia@exemplo.com', local: false, password: false } });
    expect(api.accounts.get('bia@exemplo.com')).toMatchObject({ googleSub: 'sub-bia', password: '' });
    const sent = api.calls.find((c) => c.path === '/api/v1/auth/google' && (c.body as { accept_terms?: boolean }).accept_terms);
    expect(sent?.body).toMatchObject({
      accept_terms: true,
      terms_version: expect.any(String),
    });

    const again = await auth.signInWithGoogle(BIA);
    expect(again).toMatchObject({ ok: true, session: { email: 'bia@exemplo.com' } });
  });

  it('e-mail que já tem conta com senha: o Google passa a entrar nela', async () => {
    const signup = await auth.signUp({ name: 'Bia', email: 'bia@exemplo.com', password: 'segredo123', acceptTerms: true });
    expect(signup.ok).toBe(true);
    const linked = await auth.signInWithGoogle(BIA);
    expect(linked).toMatchObject({ ok: true, session: { email: 'bia@exemplo.com', password: true } });
    expect(api.accounts.size).toBe(1);
  });

  it('conta só do Google é excluída confirmando com o mesmo Google', async () => {
    const created = await auth.signInWithGoogle(BIA, { name: 'Bia', acceptTerms: true });
    if (!created.ok) throw new Error('não criou');
    useSession.getState().start(created.session);

    const other = await auth.deleteAccount({ googleIdToken: 'google|sub-outro|x@y.com|X' });
    expect(other).toEqual({ ok: false, message: 'Use a mesma conta Google desta conta.', wrongPassword: true });
    expect(await auth.deleteAccount({ googleIdToken: BIA })).toEqual({ ok: true });
    expect(api.accounts.size).toBe(0);
    expect(useSession.getState().session).toBeNull();
  });

  it('token recusado pelo servidor vira mensagem para a tela', async () => {
    const result = await auth.signInWithGoogle('token-invalido');
    expect(result).toEqual({ ok: false, errors: {}, message: 'Não deu para confirmar sua conta Google. Tente de novo.' });
  });
});
