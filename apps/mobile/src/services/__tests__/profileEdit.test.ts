import { usernameError, validateProfile } from '@/domain/profileEdit';
import { useConsent } from '@/store/consent';
import { useLibrary } from '@/store/library';
import { useProfile } from '@/store/profile';
import { useSession } from '@/store/session';
import { createFakeApi, type FakeApi } from '@/testing/fakeApi';

import { auth } from '../auth';
import { setApiUrl } from '../config';
import { profileEdit, settleProfileExtras } from '../profileEdit';
import { forgetAccountProgress } from '../sync';
import { tokens } from '../tokens';

const PHOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';
const realFetch = globalThis.fetch;
let api: FakeApi;

/** O GET /me/avatar da API falsa devolve `{ dataUrl }` no lugar do arquivo. */
class FakeFileReader {
  result: string | null = null;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  readAsDataURL(blob: { dataUrl: string }) {
    this.result = blob.dataUrl;
    this.onload?.();
  }
}

beforeEach(async () => {
  api = createFakeApi();
  globalThis.fetch = api.handle;
  (globalThis as { FileReader?: unknown }).FileReader = FakeFileReader;
  setApiUrl(null);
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
});

async function signedIn(email = 'ana@exemplo.com', name = 'Ana') {
  setApiUrl('http://api.test');
  const result = await auth.signUp({ name, email, password: 'segredo123', acceptTerms: true });
  if (!result.ok) throw new Error('não criou');
  useSession.getState().start(result.session);
}

describe('validação do perfil', () => {
  it('segue as regras da API', () => {
    expect(usernameError('@Ana.Dev')).toBeNull();
    expect(usernameError('an')).toBe('Use pelo menos 3 caracteres.');
    expect(usernameError('ana souza')).not.toBeNull();
    expect(usernameError('admin')).toBe('Esse nome de usuário é reservado. Escolha outro.');
    expect(validateProfile({ name: 'Ana', username: '', bio: '' })).toEqual({});
    expect(validateProfile({ name: '', username: 'a', bio: 'x'.repeat(161) })).toEqual({
      name: expect.any(String),
      username: expect.any(String),
      bio: 'Use até 160 caracteres.',
    });
  });
});

describe('editar perfil com a conta da API', () => {
  it('salva nome, @ e "sobre você" no servidor e mostra no app', async () => {
    await signedIn();
    const result = await profileEdit.save({ name: ' Ana Souza ', username: '@Ana.Souza', bio: ' Aprendendo Python. ' });
    expect(result).toEqual({ ok: true });
    expect(api.accounts.get('ana@exemplo.com')).toMatchObject({ name: 'Ana Souza', username: 'ana.souza', bio: 'Aprendendo Python.' });
    expect(useProfile.getState()).toMatchObject({ nickname: 'Ana Souza', username: 'ana.souza', bio: 'Aprendendo Python.' });
    expect(useSession.getState().session).toMatchObject({ name: 'Ana Souza' });
  });

  it('nome de usuário de outra pessoa: o erro volta no campo e nada muda aqui', async () => {
    api.seed({ id: 'u-bia', name: 'Bia', email: 'bia@exemplo.com', password: 'x', username: 'kivo.fa' });
    await signedIn();
    const result = await profileEdit.save({ name: 'Ana', username: 'kivo.fa', bio: '' });
    expect(result).toEqual({ ok: false, errors: { username: 'Esse nome de usuário já está em uso. Escolha outro.' }, message: undefined });
    expect(useProfile.getState().username).toBe('');
  });

  it('foto: envia, guarda a versão e remove', async () => {
    await signedIn();
    expect(await profileEdit.setPhoto(PHOTO)).toEqual({ ok: true });
    expect(useProfile.getState().avatar).toBe(PHOTO);
    expect(useProfile.getState().avatarVersion).toMatch(/^v/);
    expect(await profileEdit.removePhoto()).toEqual({ ok: true });
    expect(useProfile.getState()).toMatchObject({ avatar: null, avatarVersion: null });
    expect(api.accounts.get('ana@exemplo.com')?.avatar).toBeNull();
  });

  it('foto recusada pelo servidor vira mensagem', async () => {
    await signedIn();
    const result = await profileEdit.setPhoto('data:image/svg+xml;base64,PHN2Zz4=');
    expect(result).toMatchObject({ ok: false, errors: { image: 'Não deu para ler a imagem. Escolha outra foto.' } });
    expect(useProfile.getState().avatar).toBeNull();
  });

  it('em outro aparelho, o @, o "sobre você" e a foto chegam com a conta', async () => {
    await signedIn();
    await profileEdit.save({ name: 'Ana', username: 'ana.dev', bio: 'Oi' });
    await profileEdit.setPhoto(PHOTO);
    const version = useProfile.getState().avatarVersion;

    // Aparelho novo: nada aqui ainda.
    useProfile.getState().update({ username: '', bio: '', avatar: null, avatarVersion: null });
    const user = await (await api.handle('http://api.test/api/v1/me/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${tokens.access()}` },
      body: JSON.stringify({ nickname: 'Ana', knowledge: null, goal: null, interests: [], daily_minutes: 10, diagnosis_score: null, age_group: null }),
    })).json();
    await settleProfileExtras(user);
    expect(useProfile.getState()).toMatchObject({ username: 'ana.dev', bio: 'Oi', avatar: PHOTO, avatarVersion: version });
  });

  it('criança: sem foto e sem "sobre você"', async () => {
    await signedIn();
    useProfile.getState().update({ ageGroup: 'kids' });
    expect(await profileEdit.setPhoto(PHOTO)).toEqual({ ok: false, errors: {}, message: 'Contas de crianças usam o mascote como foto.' });
    expect(await profileEdit.save({ name: 'Leo', username: 'leo.coder', bio: 'Tenho 9 anos' })).toEqual({ ok: true });
    const sent = api.calls.filter((c) => c.method === 'PATCH').at(-1)?.body as Record<string, unknown>;
    expect(sent).not.toHaveProperty('bio');
    expect(useProfile.getState().bio).toBe('');
  });
});

describe('sem servidor', () => {
  it('conta só deste aparelho: tudo fica aqui', async () => {
    useSession.getState().start({ kind: 'account', name: 'Ana', email: 'ana@exemplo.com', since: '2026-11-01', local: true });
    expect(await profileEdit.save({ name: 'Ana Lu', username: 'ana.lu', bio: 'Oi' })).toEqual({ ok: true });
    expect(await profileEdit.setPhoto(PHOTO)).toEqual({ ok: true });
    expect(useProfile.getState()).toMatchObject({ nickname: 'Ana Lu', username: 'ana.lu', bio: 'Oi', avatar: PHOTO });
    expect(api.calls).toHaveLength(0);
  });

  it('visitante não tem nome de usuário', async () => {
    useSession.getState().start({ kind: 'guest', since: '2026-11-01' });
    expect(await profileEdit.save({ name: 'Visitante', username: 'quer.um', bio: '' })).toEqual({ ok: true });
    expect(useProfile.getState()).toMatchObject({ nickname: 'Visitante', username: '' });
  });
});
