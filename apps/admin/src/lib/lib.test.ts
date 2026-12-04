import { describe, expect, it } from 'vitest';

// As regras de formato do app (sem dependências): o que o painel oferece como modelo tem de passar nelas.
import { contentProblems } from '../../../mobile/src/content/schema';

import { toApiError } from './api-core';
import { captchaTokenFrom, turnstileSiteKey } from './captcha';
import { diffCounts, diffLines, withContext } from './diff';
import { panelUrl, safeReturnPath, withoutBase } from './paths';
import { formatAgo, formatMoney, KIND_LABELS, percent, planLabel, ROLE_HINTS, ROLE_LABELS, STATUS_LABELS } from './labels';
import { navFor } from './navigation';
import {
  isId,
  issuesToErrors,
  isVersion,
  KINDS,
  loginSchema,
  newContentSchema,
  one,
  orgActivateSchema,
  orgSchema,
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
        'natal-treno',
        'natal-fabrica',
        'natal-pisca',
        'natal-lista',
        'natal-rota',
        'natal-meias',
        'natal-esteira',
        'natal-prateleira',
        'natal-biscoitos',
        'natal-golpe',
        'natal-sueter',
        'natal-saco',
        'natal-batalha',
        'natal-defesa',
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
      'Acessos',
      'Segurança',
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

describe('diferença entre a versão publicada e o rascunho', () => {
  it('marca só as linhas que mudaram', () => {
    const lines = diffLines('a\nb\nc\nd', 'a\nB\nc\nd\ne');
    expect(lines.map((l) => `${l.kind[0]}${l.text}`)).toEqual(['sa', 'rb', 'aB', 'sc', 'sd', 'ae']);
    expect(diffCounts(lines)).toEqual({ added: 2, removed: 1 });
  });

  it('textos iguais não têm diferença', () => {
    expect(diffCounts(diffLines('x\ny', 'x\ny'))).toEqual({ added: 0, removed: 0 });
  });

  it('esconde os trechos longos sem mudança', () => {
    const before = Array.from({ length: 20 }, (_, i) => `l${i}`).join('\n');
    const after = before.replace('l10', 'L10');
    const chunks = withContext(diffLines(before, after), 2);
    expect(chunks[0]).toEqual({ kind: 'skip', count: 8 });
    expect(chunks.filter((c) => c.kind !== 'skip')).toHaveLength(6);
    expect(chunks.at(-1)).toEqual({ kind: 'skip', count: 7 });
  });

  it('numera as linhas dos dois lados', () => {
    const [, removed, added] = diffLines('a\nb', 'a\nc');
    expect(removed).toMatchObject({ kind: 'removed', oldNo: 2 });
    expect(added).toMatchObject({ kind: 'added', newNo: 2 });
  });
});

describe('textos do painel', () => {
  it('último uso em palavras', () => {
    const now = new Date('2026-11-30T12:00:00Z');
    expect(formatAgo(null, now)).toBe('Nunca');
    expect(formatAgo('2026-11-30T11:59:40Z', now)).toBe('Agora');
    expect(formatAgo('2026-11-30T11:15:00Z', now)).toBe('Há 45 min');
    expect(formatAgo('2026-11-30T07:00:00Z', now)).toBe('Há 5 h');
    expect(formatAgo('2026-11-29T10:00:00Z', now)).toBe('Ontem');
    expect(formatAgo('2026-11-20T12:00:00Z', now)).toBe('Há 10 dias');
  });

  it('porcentagem sem dividir por zero', () => {
    expect(percent(1, 3)).toBe(33);
    expect(percent(5, 0)).toBe(0);
  });

  it('valores em reais e planos', () => {
    expect(formatMoney(2990)).toMatch(/R\$\s?29,90/);
    expect(planLabel(null)).toBe('Free');
    expect(planLabel('family')).toBe('Família');
  });
});

describe('formulários de escolas', () => {
  it('aceita uma escola sem e-mail e confere as vagas', () => {
    expect(orgSchema.safeParse({ name: 'Escola A', kind: 'school', plan_id: 'pro', seats: '30', contact_email: '' }).success).toBe(true);
    const bad = orgSchema.safeParse({ name: 'E', kind: 'school', plan_id: 'pro', seats: '0', contact_email: 'x' });
    expect(bad.success).toBe(false);
  });

  it('ativação manual pede como foi pago', () => {
    expect(orgActivateSchema.safeParse({ months: '12', note: '' }).success).toBe(false);
    expect(orgActivateSchema.safeParse({ months: '12', note: 'empenho 123' }).success).toBe(true);
  });
});

describe('captcha do login', () => {
  it('só aceita algo com cara de token', () => {
    expect(captchaTokenFrom('0.abc_DEF-123.xyz')).toBe('0.abc_DEF-123.xyz');
    expect(captchaTokenFrom('  0.abc  ')).toBe('0.abc');
    for (const bad of [null, '', '   ', 'com espaço', 'x'.repeat(2049), 'quebra\nde linha']) {
      expect(captchaTokenFrom(bad)).toBeNull();
    }
  });

  it('a chave pública vem do ambiente, lida a cada pedido', () => {
    const before = process.env.KIVO_TURNSTILE_SITE_KEY;
    delete process.env.KIVO_TURNSTILE_SITE_KEY;
    expect(turnstileSiteKey()).toBeNull();
    process.env.KIVO_TURNSTILE_SITE_KEY = ' 0x4AAA-site ';
    expect(turnstileSiteKey()).toBe('0x4AAA-site');
    if (before === undefined) delete process.env.KIVO_TURNSTILE_SITE_KEY;
    else process.env.KIVO_TURNSTILE_SITE_KEY = before;
  });
});
