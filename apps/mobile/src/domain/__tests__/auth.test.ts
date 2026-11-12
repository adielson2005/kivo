import {
  emailError,
  firstErrorField,
  nameError,
  nameFromEmail,
  passwordError,
  passwordStrength,
  validateAuth,
} from '../auth';
import { loginMood } from '../loginMascot';

describe('e-mail', () => {
  it.each([
    ['', 'Digite seu e-mail.'],
    ['ana.gmail.com', 'Falta o @ no e-mail.'],
    ['ana @gmail.com', 'O e-mail não pode ter espaços.'],
    ['ana@gmail', 'Confira o final do e-mail (ex.: nome@gmail.com).'],
  ])('"%s" → %s', (input, message) => {
    expect(emailError(input)).toBe(message);
  });

  it('aceita e-mail válido, com espaços nas pontas', () => {
    expect(emailError('  ana@gmail.com ')).toBeNull();
  });
});

describe('nome', () => {
  it('pede um nome e limita o tamanho', () => {
    expect(nameError('  ')).toBe('Como podemos te chamar?');
    expect(nameError('a'.repeat(25))).toBe('Use até 24 caracteres.');
    expect(nameError('Bia')).toBeNull();
  });
});

describe('senha', () => {
  it('ao entrar, só exige que não esteja vazia', () => {
    expect(passwordError('', 'signin')).toBe('Digite sua senha.');
    expect(passwordError('x', 'signin')).toBeNull();
  });

  it('ao criar conta: 8+ caracteres, letras e números, nada de senha comum', () => {
    expect(passwordError('abc1', 'signup')).toBe('Use pelo menos 8 caracteres.');
    expect(passwordError('senha123', 'signup')).toBe('Essa senha é muito comum. Escolha outra.');
    expect(passwordError('somenteletras', 'signup')).toBe('Misture letras e números.');
    expect(passwordError('kivo2026lab', 'signup')).toBeNull();
  });

  it('mede a força com uma dica do que melhorar', () => {
    expect(passwordStrength('')).toMatchObject({ score: 0 });
    expect(passwordStrength('12345678')).toMatchObject({ score: 1, label: 'Fraca', tip: 'Essa senha é muito comum. Escolha outra.' });
    expect(passwordStrength('kivo2026lab')).toMatchObject({ score: 2, label: 'Razoável' });
    expect(passwordStrength('kivo2026laboratorio')).toMatchObject({ score: 3, label: 'Boa' });
    expect(passwordStrength('Kivo-2026-Laboratorio')).toMatchObject({ score: 4, label: 'Forte', tip: null });
  });
});

describe('formulário', () => {
  it('valida só os campos do modo e aponta o primeiro erro na ordem da tela', () => {
    const signin = validateAuth('signin', { email: 'x', password: '' });
    expect(Object.keys(signin).sort()).toEqual(['email', 'password']);
    expect(firstErrorField('signin', signin)).toBe('email');

    const signup = validateAuth('signup', { name: '', email: 'ana@gmail.com', password: 'curta1' });
    expect(Object.keys(signup).sort()).toEqual(['name', 'password']);
    expect(firstErrorField('signup', signup)).toBe('name');
  });

  it('cria um nome para cumprimentar a partir do e-mail', () => {
    expect(nameFromEmail('ana.souza@gmail.com')).toBe('Ana');
    expect(nameFromEmail('JOAO_12@x.com')).toBe('Joao');
    expect(nameFromEmail('123@x.com')).toBe('');
  });
});

describe('mascote da tela de entrada', () => {
  const base = { mode: 'signin' as const, focus: null, showPassword: false, status: 'idle' as const };

  it('acena ao chegar e convida ao criar conta', () => {
    expect(loginMood(base)).toMatchObject({ pose: 'wave' });
    expect(loginMood({ ...base, mode: 'signup' })).toMatchObject({ pose: 'thumbsUp' });
  });

  it('tampa os olhos na senha e espia, com alerta, se ela estiver visível', () => {
    expect(loginMood({ ...base, focus: 'password' })).toMatchObject({ pose: 'cover', peek: false });
    const visible = loginMood({ ...base, focus: 'password', showPassword: true });
    expect(visible).toMatchObject({ pose: 'cover', peek: true });
    expect(visible.line).toMatch(/ninguém está olhando/);
  });

  it('ajuda no erro, confere ao enviar e comemora pelo nome', () => {
    expect(loginMood({ ...base, focus: 'email', error: 'Falta o @ no e-mail.' })).toMatchObject({ pose: 'think', line: 'Quase! Falta o @ no e-mail.' });
    expect(loginMood({ ...base, status: 'loading' })).toMatchObject({ pose: 'laptop' });
    expect(loginMood({ ...base, status: 'success', name: 'Bia' })).toMatchObject({ pose: 'celebrate', line: 'Tudo certo, Bia! Vamos nessa.' });
  });

  it('explica o destaque tocado, mas o formulário tem prioridade', () => {
    expect(loginMood({ ...base, tip: 'São 5 mini-jogos.' })).toMatchObject({ pose: 'point', line: 'São 5 mini-jogos.' });
    expect(loginMood({ ...base, tip: 'São 5 mini-jogos.', focus: 'password' })).toMatchObject({ pose: 'cover' });
    expect(loginMood({ ...base, tip: 'São 5 mini-jogos.', error: 'Digite seu e-mail.' })).toMatchObject({ pose: 'think' });
  });
});
