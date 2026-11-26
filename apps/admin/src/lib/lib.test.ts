import { describe, expect, it } from 'vitest';

// As regras de formato do app (sem dependências): o que o painel oferece como modelo tem de passar nelas.
import { contentProblems } from '../../../mobile/src/content/schema';

import { toApiError } from './api-core';
import { panelUrl, safeReturnPath, withoutBase } from './paths';
import { KIND_LABELS, ROLE_HINTS, ROLE_LABELS, STATUS_LABELS } from './labels';
import { navFor } from './navigation';
import {
  isId,
  issuesToErrors,
  isVersion,
  KINDS,
  loginSchema,
  newContentSchema,
  one,
  parseJsonObject,
  templateFor,
} from './schemas';
import type { Perm } from './types';

describe('o que chega do navegador', () => {
  it('só um UUID segue para a API como id', () => {
    expect(isId('7b7334b3-3bac-42b2-8a87-a51f2b2b1c84')).toBe(true);
    for (const bad of ['../../users/x', '7b7334b3', '', 12, null, undefined, ['7b7334b3-3bac-42b2-8a87-a51f2b2b1c84']]) {
      expect(isId(bad)).toBe(false);
    }
  });

  it('a versão é um número inteiro a partir de 1', () => {
    expect(isVersion(3)).toBe(true);
    for (const bad of [0, -1, 1.5, '2', Number.NaN, null]) expect(isVersion(bad)).toBe(false);
  });

  it('parâmetro repetido na URL vale o primeiro', () => {
    expect(one(['a', 'b'])).toBe('a');
    expect(one('a')).toBe('a');
    expect(one(undefined)).toBeUndefined();
    expect(one([])).toBeUndefined();
  });
});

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

  it('os modelos têm todos os campos que o app lê: preenchidos os textos, passam nas regras dele', () => {
    /** Como alguém preenchendo o modelo: todo texto em branco ganha conteúdo. */
    const filled = (value: unknown): unknown =>
      value === ''
        ? 'texto'
        : Array.isArray(value)
          ? value.map(filled)
          : value && typeof value === 'object'
            ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, k === 'id' ? v : filled(v)]))
            : value;
    const refs = [
      ...KINDS.filter((kind) => kind !== 'game_level').map((kind) => [kind, 'novo'] as const),
      ...[
        'algorithm',
        'bug-hunt',
        'complete-code',
        'memory',
        'lightning',
        'database',
        'binary',
        'trace',
        'gates',
        'guess',
        'sort',
        'pattern',
        'robot',
        'hanoi',
        'graph',
        'cipher',
        'rgb',
        'detective',
        'network',
        'ui-builder',
        'ai-review',
        'password',
        'phishing',
        'stack',
        'flow',
        'pixels',
        'terminal',
        'types',
        'bst',
        'states',
      ].map((game) => ['game_level', `${game}:nova`] as const),
    ];
    for (const [kind, ref] of refs) {
      expect({ ref, problems: contentProblems(kind, ref, filled(templateFor(kind, ref))) }).toEqual({ ref, problems: [] });
    }
    // Em branco, o modelo ainda não passa: a API diz o que falta.
    expect(contentProblems('term', 'novo', templateFor('term', 'novo'))).toEqual(['data.name', 'data.simple']);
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

describe('volta depois de renovar a sessão', () => {
  it('só aceita caminhos do próprio painel', () => {
    expect(safeReturnPath('/conteudo/123?feito=salvo')).toBe('/conteudo/123?feito=salvo');
    expect(safeReturnPath('/')).toBe('/');
    for (const bad of [null, undefined, '', 'conteudo', '//phishing.com', '/\\phishing.com', 'https://phishing.com']) {
      expect(safeReturnPath(bad)).toBe('/');
    }
  });
});

describe('caminhos sem prefixo (painel rodando sozinho)', () => {
  it('não mexe no caminho e monta o endereço na raiz', () => {
    expect(withoutBase('/conteudo')).toBe('/conteudo');
    expect(panelUrl('/entrar?motivo=expirou', 'https://kivo.app/conteudo').href).toBe('https://kivo.app/entrar?motivo=expirou');
  });
});
