/**
 * Validação dos formulários do painel (React Hook Form + Zod). Só o formato: as regras de
 * negócio (o que uma aula precisa ter, quem pode aprovar) ficam na API, que responde por campo.
 */
import { z } from 'zod';

import type { ContentKind } from './types';

export const KINDS = ['lesson', 'assessment', 'game_level', 'term', 'profession', 'quick_challenge'] as const;

/** Mesmo formato de id que a API aceita (ex.: "variaveis", "bug-hunt:3"). */
export const REF_PATTERN = /^[a-z0-9][a-z0-9_-]*(:[a-z0-9][a-z0-9_-]*)?$/;

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Digite seu e-mail.').pipe(z.email('Confira o e-mail.')),
  password: z.string().min(1, 'Digite sua senha.'),
});
export type LoginValues = z.infer<typeof loginSchema>;

/** Converte o texto do editor em objeto JSON, com uma mensagem clara quando não dá. */
export function parseJsonObject(text: string): { ok: true; value: Record<string, unknown> } | { ok: false; message: string } {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    return { ok: false, message: `JSON inválido: ${(error as Error).message}` };
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ok: false, message: 'Os dados precisam ser um objeto JSON: { ... }.' };
  }
  return { ok: true, value: value as Record<string, unknown> };
}

const jsonObject = z.string().superRefine((text, ctx) => {
  const parsed = parseJsonObject(text);
  if (!parsed.ok) ctx.addIssue({ code: 'custom', message: parsed.message });
});

/** O nome do item não é um campo à parte: vem de dentro dos dados, como o app mostra. */
export const contentSchema = z.object({ data: jsonObject });
export type ContentValues = z.infer<typeof contentSchema>;

export const newContentSchema = contentSchema.extend({
  kind: z.enum(KINDS, 'Escolha o tipo.'),
  ref: z
    .string()
    .trim()
    .min(1, 'Dê um id.')
    .max(128, 'Use até 128 caracteres.')
    .regex(REF_PATTERN, 'Use minúsculas, números e hífens (fases: jogo:fase, ex.: bug-hunt:7).'),
});
export type NewContentValues = z.infer<typeof newContentSchema>;

export const reviewNoteSchema = z.object({
  note: z.string().trim().min(1, 'Diga o que precisa mudar.').max(1000, 'Use até 1000 caracteres.'),
});

export const prettyJson = (value: unknown) => JSON.stringify(value, null, 2);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * As ações do servidor são endereços públicos: os argumentos (inclusive os presos com .bind)
 * vêm do navegador e podem ter sido trocados. Um id só segue para a API se for um UUID.
 */
export const isId = (value: unknown): value is string => typeof value === 'string' && UUID.test(value);

export const isVersion = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1;

/** Parâmetro repetido na URL (?q=a&q=b) chega como lista: vale o primeiro. */
export const one = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

/** Erros do Zod no mesmo formato dos erros por campo da API ({ campo: mensagem }). */
export function issuesToErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form';
    errors[key] ??= issue.message;
  }
  return errors;
}

const question = (id: string) => ({
  id,
  options: [
    { id: 'a', text: '' },
    { id: 'b', text: '' },
  ],
  correct: 'a',
  explanation: '',
  conceptId: '',
});

/** Fase de jogo: cada jogo tem as suas peças (o jogo vem antes dos dois-pontos no id). */
function levelTemplate(game: string, id: string): Record<string, unknown> {
  const head = { id, title: '', xp: 20 };
  const about = { concept: '', conceptId: '', story: '' };
  switch (game) {
    case 'algorithm':
      return {
        ...head,
        ...about,
        lang: 'pseudo',
        blocks: [
          { id: 'a', text: '', hint: '' },
          { id: 'b', text: '', hint: '' },
        ],
        solution: ['a', 'b'],
        success: '',
      };
    case 'bug-hunt':
      return {
        ...head,
        lang: 'python',
        goal: '',
        lines: [''],
        bugLine: 0,
        hints: [''],
        fixes: [
          { id: 'a', line: '', correct: true, why: '' },
          { id: 'b', line: '', why: '' },
        ],
        concept: '',
        conceptId: '',
        kind: 'Sintaxe',
        explanation: '',
      };
    case 'complete-code':
      return { ...head, ...about, lang: 'python', lines: ['{{0}}'], answers: [''], bank: [''], hint: '', success: '' };
    case 'memory':
      return {
        ...head,
        ...about,
        pairs: [
          { id: 'a', term: '', meaning: '' },
          { id: 'b', term: '', meaning: '' },
        ],
        success: '',
      };
    case 'lightning':
      return { ...head, concept: '', story: '', questions: [{ ...question('p1'), prompt: '' }] };
    case 'database':
      return {
        ...head,
        ...about,
        table: { name: '', columns: [''], rows: [{ id: 'a', cells: [''] }] },
        queries: [{ id: 'c1', ask: '', sql: '', rows: [], hint: '', explanation: '' }],
        success: '',
      };
    case 'binary':
      return {
        ...head,
        ...about,
        bits: 4,
        targets: [{ id: 'n1', value: 1, hint: '', explanation: '' }],
        success: '',
      };
    case 'trace':
      return {
        ...head,
        ...about,
        questions: [
          {
            id: 'c1',
            code: { lang: 'python', lines: [''] },
            ask: 'O que aparece na tela?',
            options: [
              { id: 'a', text: '' },
              { id: 'b', text: '' },
            ],
            correct: 'a',
            hint: '',
            steps: [],
            explanation: '',
          },
        ],
        success: '',
      };
    default:
      // Ainda sem o jogo no id: o resto do modelo aparece quando o id for "jogo:fase".
      return head;
  }
}

/**
 * Ponto de partida para um item novo de cada tipo, no formato do app: todos os campos que
 * ele lê já estão aqui, em branco. (Um teste confere estes modelos com as regras do app.)
 */
export function templateFor(kind: ContentKind, ref: string): Record<string, unknown> {
  const [game, level] = ref.includes(':') ? ref.split(':') : ['', ref];
  const id = level ?? '';
  switch (kind) {
    case 'lesson':
    case 'assessment':
      return {
        id,
        title: '',
        subtitle: '',
        minutes: 4,
        level: 'Básico',
        kind,
        ...(kind === 'assessment' ? { passRatio: 0.7 } : {}),
        steps: [{ kind: 'intro', objective: '', outline: [] }],
      };
    case 'game_level':
      return levelTemplate(game ?? '', id);
    case 'term':
      return {
        id,
        name: '',
        category: 'Programação',
        simple: '',
        technical: '',
        example: '',
        professions: [],
        related: [],
        translations: { en: '', es: '', fr: '', zh: { hanzi: '', pinyin: '' } },
      };
    case 'profession':
      return { id, name: '', area: 'dev', oneLiner: '' };
    case 'quick_challenge':
      return { ...question(id), question: '' };
  }
}
