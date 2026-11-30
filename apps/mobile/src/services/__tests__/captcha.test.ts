import { createFakeApi, type FakeApi } from '@/testing/fakeApi';

import { auth } from '../auth';
import { setApiUrl } from '../config';
import { forgetAccountProgress } from '../sync';
import { tokens } from '../tokens';

const realFetch = globalThis.fetch;
let api: FakeApi;

beforeEach(async () => {
  api = createFakeApi();
  globalThis.fetch = api.handle;
  setApiUrl('http://api.test');
  forgetAccountProgress();
  await tokens.clear();
  api.seed({ id: 'u-ana', name: 'Ana', email: 'ana@exemplo.com', password: 'segredo123' });
});

afterAll(() => {
  globalThis.fetch = realFetch;
  setApiUrl(null);
});

describe('captcha pedido pela API', () => {
  it('devolve a chave do widget e, com o token, entra', async () => {
    api.setCaptcha('site-key-teste');
    const asked = await auth.signIn({ email: 'ana@exemplo.com', password: 'segredo123' });
    expect(asked).toEqual({
      ok: false,
      errors: {},
      message: 'Por segurança, confirme que você não é um robô.',
      captcha: 'site-key-teste',
    });

    const solved = await auth.signIn({ email: 'ana@exemplo.com', password: 'segredo123', captchaToken: 'captcha-ok' });
    expect(solved.ok).toBe(true);
    const sent = api.calls.filter((c) => c.path === '/api/v1/auth/login').map((c) => c.body);
    expect(sent[1]).toMatchObject({ captcha_token: 'captcha-ok' });
  });

  it('token recusado também pede o captcha de novo', async () => {
    api.setCaptcha('site-key-teste');
    const result = await auth.signIn({ email: 'ana@exemplo.com', password: 'segredo123', captchaToken: 'velho' });
    expect(result).toMatchObject({ ok: false, captcha: 'site-key-teste' });
  });

  it('sem captcha pedido, o token nem vai na chamada', async () => {
    await auth.signIn({ email: 'ana@exemplo.com', password: 'segredo123' });
    expect(api.calls.find((c) => c.path === '/api/v1/auth/login')?.body).toEqual({
      email: 'ana@exemplo.com',
      password: 'segredo123',
    });
  });
});
