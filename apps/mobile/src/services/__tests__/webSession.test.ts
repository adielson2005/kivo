/**
 * Sessão no site: o token de renovação fica num cookie HttpOnly da API, nunca no localStorage
 * (AsyncStorage na web). O app só manda `X-Kivo-Client: web` e o corpo vazio.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { authed } from '@/services/api';
import { setApiUrl } from '@/services/config';
import { IN_COOKIE, refreshBody, tokens } from '@/services/tokens';
import { useSession } from '@/store/session';

const realFetch = globalThis.fetch;
const realOS = Platform.OS;
const calls: { url: string; init: RequestInit }[] = [];

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

beforeEach(async () => {
  Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
  calls.length = 0;
  setApiUrl('http://api.test');
  await AsyncStorage.clear();
  await tokens.clear();
  useSession.getState().start({ kind: 'account', name: 'Ana', email: 'a@x.com', since: '', local: false, userId: 'u-1' });
  globalThis.fetch = jest.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    if (String(url).endsWith('/auth/refresh')) return json({ access_token: 'novo', refresh_token: '', expires_in: 900 });
    return json({ ok: true });
  }) as typeof fetch;
});

afterAll(() => {
  Object.defineProperty(Platform, 'OS', { value: realOS, configurable: true });
  globalThis.fetch = realFetch;
  setApiUrl(null);
});

it('nada da renovação fica no armazenamento do navegador', async () => {
  await tokens.save({ access_token: 'acesso', refresh_token: '', expires_in: 900 });
  expect(await AsyncStorage.getItem('kivo.refresh-token')).toBeNull();
  expect(await tokens.refreshToken()).toBe(IN_COOKIE);
  expect(refreshBody(IN_COOKIE)).toEqual({});
});

it('renova pelo cookie, com o cabeçalho do site', async () => {
  await expect(authed('/api/v1/me')).resolves.toEqual({ ok: true });
  const [renew, me] = calls;
  expect(renew.url).toBe('http://api.test/api/v1/auth/refresh');
  expect(renew.init.body).toBe('{}');
  expect(renew.init.credentials).toBe('include');
  expect((renew.init.headers as Record<string, string>)['X-Kivo-Client']).toBe('web');
  expect((me.init.headers as Record<string, string>).Authorization).toBe('Bearer novo');
});

it('o token antigo do localStorage vai uma última vez e sai de lá', async () => {
  await AsyncStorage.setItem('kivo.refresh-token', 'antigo-antigo-antigo-antigo');
  await authed('/api/v1/me');
  expect(calls[0].init.body).toBe(JSON.stringify({ refresh_token: 'antigo-antigo-antigo-antigo' }));
  expect(await AsyncStorage.getItem('kivo.refresh-token')).toBeNull();
});
