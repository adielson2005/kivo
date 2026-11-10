import { describe, expect, it } from 'vitest';

import { toApiError } from './api-core';
import { KIND_LABELS, ROLE_HINTS, ROLE_LABELS, STATUS_LABELS } from './labels';
import { navFor } from './navigation';
import { issuesToErrors, KINDS, loginSchema, newContentSchema, parseJsonObject, templateFor } from './schemas';
import type { Perm } from './types';

describe('formulários', () => {
  it('entrar: e-mail e senha obrigatórios, com mensagens em português', () => {
    const result = loginSchema.safeParse({ email: 'ana', password: '' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(issuesToErrors(result.error)).toEqual({ email: 'Confira o e-mail.', password: 'Digite sua senha.' });
    }
    expect(loginSchema.safeParse({ email: ' ana@exemplo.com ', password: 'x' }).data?.email).toBe('ana@exemplo.com');
  });

  it('o JSON do editor precisa ser um objeto', () => {
    expect(parseJsonObject('{"a": 1}')).toEqual({ ok: true, value: { a: 1 } });
    expect(parseJsonObject('[1]')).toMatchObject({ ok: false, message: 'Os dados precisam ser um objeto JSON: { ... }.' });
    expect(parseJsonObject('{a:')).toMatchObject({ ok: false });
  });

  it('o id segue o formato da API (fases: jogo:fase)', () => {
    const base = { kind: 'game_level', title: 'Fase', data: '{}' };
    expect(newContentSchema.safeParse({ ...base, ref: 'bug-hunt:7' }).success).toBe(true);
    expect(newContentSchema.safeParse({ ...base, ref: 'Bug Hunt' }).success).toBe(false);
  });

  it('cada tipo tem um modelo de partida que o editor aceita', () => {
    for (const kind of KINDS) {
      const template = templateFor(kind, kind === 'game_level' ? 'memory:nova' : 'novo');
      expect(parseJsonObject(JSON.stringify(template)).ok).toBe(true);
    }
    expect(templateFor('game_level', 'memory:nova')).toMatchObject({ id: 'nova', xp: 20 });
  });
});

describe('erros da API', () => {
  it('mensagem e erros por campo vêm prontos para a tela', () => {
    const error = toApiError(422, { detail: { message: 'Confira os campos.', errors: { 'data.xp': 'XP de 1 a 50.' } } });
    expect(error).toMatchObject({ status: 422, message: 'Confira os campos.', fields: { 'data.xp': 'XP de 1 a 50.' } });
  });

  it('validação automática (lista) e falhas sem corpo também viram mensagem', () => {
    expect(toApiError(422, { detail: [{ loc: ['body', 'ref'], msg: 'x' }] }).fields).toEqual({ ref: 'Confira este campo.' });
    expect(toApiError(500, null).message).toBe('A API teve um problema. Tente de novo daqui a pouco.');
  });
});

describe('menu do painel', () => {
  const menu = (...permissions: Perm[]) => navFor({ permissions }).map((item) => item.label);

  it('cada perfil vê só o que pode usar', () => {
    expect(menu('panel', 'content.read')).toEqual(['Início', 'Conteúdo']);
    expect(menu('panel', 'content.read', 'content.edit')).toEqual(['Início', 'Conteúdo', 'Revisão']);
    expect(menu('panel', 'content.read', 'content.review', 'users.read', 'users.roles', 'audit.read')).toEqual([
      'Início',
      'Conteúdo',
      'Revisão',
      'Usuários e perfis',
      'Auditoria',
    ]);
  });
});

describe('rótulos', () => {
  it('todo tipo, situação e perfil tem nome em português', () => {
    expect(Object.keys(KIND_LABELS).sort()).toEqual([...KINDS].sort());
    expect(Object.keys(STATUS_LABELS)).toEqual(['draft', 'review', 'published', 'archived']);
    expect(Object.keys(ROLE_HINTS).sort()).toEqual(Object.keys(ROLE_LABELS).sort());
  });
});
