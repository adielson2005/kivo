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
    case 'gates':
      return {
        ...head,
        ...about,
        puzzles: [{ id: 'p1', inputs: ['A', 'B'], expr: { op: 'AND', args: ['A', 'B'] }, want: true, hint: '', explanation: '' }],
        success: '',
      };
    case 'guess':
      return { ...head, ...about, rounds: [{ id: 'r1', min: 1, max: 10, secret: 7, maxTries: 4, explanation: '' }], success: '' };
    case 'sort':
      return { ...head, ...about, rounds: [{ id: 'r1', values: [3, 1, 2], explanation: '' }], success: '' };
    case 'pattern':
      return {
        ...head,
        ...about,
        questions: [
          {
            id: 'q1',
            sequence: ['', '', ''],
            options: [
              { id: 'a', text: '' },
              { id: 'b', text: '' },
            ],
            correct: 'a',
            hint: '',
            explanation: '',
          },
        ],
        success: '',
      };
    case 'robot':
      return {
        ...head,
        ...about,
        maps: [
          {
            id: 'm1',
            cols: 4,
            rows: 3,
            start: { x: 0, y: 1, dir: 'E' },
            goal: { x: 3, y: 1 },
            walls: [],
            maxBlocks: 4,
            hint: '',
            explanation: '',
          },
        ],
        success: '',
      };
    case 'hanoi':
      return { ...head, ...about, discs: 3, success: '' };
    case 'graph':
      return {
        ...head,
        ...about,
        maps: [
          {
            id: 'm1',
            nodes: [
              { id: 'a', label: 'A', x: 0, y: 50 },
              { id: 'b', label: 'B', x: 50, y: 0 },
              { id: 'c', label: 'C', x: 100, y: 50 },
            ],
            edges: [
              { from: 'a', to: 'b', cost: 1 },
              { from: 'b', to: 'c', cost: 1 },
              { from: 'a', to: 'c', cost: 3 },
            ],
            start: 'a',
            end: 'c',
            hint: '',
            explanation: '',
          },
        ],
        success: '',
      };
    case 'cipher':
      return { ...head, ...about, messages: [{ id: 'm1', plain: '', shift: 3, showKey: true, hint: '', explanation: '' }], success: '' };
    case 'rgb':
      return {
        ...head,
        ...about,
        values: [0, 255],
        targets: [{ id: 'c1', name: '', rgb: [255, 0, 0], explanation: '' }],
        success: '',
      };
    case 'detective':
      return { ...head, ...about, cases: [{ id: 'c1', ask: '', log: ['', ''], line: 0, hint: '', explanation: '' }], success: '' };
    case 'network':
      return {
        ...head,
        ...about,
        targets: [
          { id: 'd1', name: '', kind: 'laptop', ip: '192.168.0.10' },
          { id: 'd2', name: '', kind: 'internet' },
        ],
        routes: [{ prefix: '*', to: 'd2' }],
        dns: [],
        packets: [{ id: 'p1', what: '', to: '192.168.0.10', hint: '', explanation: '' }],
        success: '',
      };
    case 'ui-builder':
      return {
        ...head,
        ...about,
        screens: [{ id: 't1', brief: '', target: ['title', 'text', 'button'], extra: [], sketch: true, hint: '', explanation: '' }],
        success: '',
      };
    case 'password':
      return {
        ...head,
        ...about,
        rounds: [{ id: 'r1', ask: '', options: [{ id: 'a', text: '' }, { id: 'b', text: '' }], correct: 'a', hint: '', explanation: '' }],
        success: '',
      };
    case 'phishing':
      return {
        ...head,
        ...about,
        messages: [{ id: 'm1', channel: 'email', from: '', body: '', scam: true, clues: [''], hint: '', explanation: '' }],
        success: '',
      };
    case 'stack':
      return { ...head, ...about, puzzles: [{ id: 'p1', mode: 'pilha', ops: ['A', 'B', '-', '-'], hint: '', explanation: '' }], success: '' };
    case 'flow':
      return {
        ...head,
        ...about,
        charts: [
          {
            id: 'c1',
            input: '',
            start: 'inicio',
            nodes: [
              { id: 'inicio', kind: 'start', text: '', next: 'q1' },
              { id: 'q1', kind: 'decision', text: '', yes: 'sim', no: 'nao', answer: true },
              { id: 'sim', kind: 'end', text: '' },
              { id: 'nao', kind: 'end', text: '' },
            ],
            hint: '',
            explanation: '',
          },
        ],
        success: '',
      };
    case 'pixels':
      return { ...head, ...about, arts: [{ id: 'a1', name: '', rows: ['010', '111', '010'], hint: '', explanation: '' }], success: '' };
    case 'terminal':
      return {
        ...head,
        ...about,
        tasks: [
          { id: 't1', ask: '', folders: ['pasta'], files: [{ folder: 'pasta', name: 'arquivo.txt' }], target: 'arquivo.txt', hint: '', explanation: '' },
        ],
        success: '',
      };
    case 'types':
      return { ...head, ...about, rounds: [{ id: 'r1', values: [{ text: '42', type: 'int' }], hint: '', explanation: '' }], success: '' };
    case 'bst':
      return { ...head, ...about, rounds: [{ id: 'r1', tree: [50], insert: [30], hint: '', explanation: '' }], success: '' };
    case 'states':
      return {
        ...head,
        ...about,
        machines: [
          {
            id: 'm1',
            ask: '',
            states: [
              { id: 'a', label: '' },
              { id: 'b', label: '' },
            ],
            transitions: [{ from: 'a', event: '', to: 'b' }],
            start: 'a',
            goal: 'b',
            hint: '',
            explanation: '',
          },
        ],
        success: '',
      };
    case 'ai-review':
      return {
        ...head,
        ...about,
        cases: [
          {
            id: 'c1',
            prompt: '',
            reply: '',
            ask: '',
            options: [
              { id: 'a', text: '' },
              { id: 'b', text: '' },
            ],
            correct: 'a',
            hint: '',
            explanation: '',
          },
        ],
        success: '',
      };
    case 'natal-treno':
      return {
        ...head,
        ...about,
        maps: [
          {
            id: 'm1',
            cols: 4,
            rows: 1,
            start: { x: 0, y: 0, dir: 'L' },
            chimneys: [{ x: 3, y: 0 }],
            trees: [],
            maxBlocks: 2,
            solution: { blocks: [{ cmd: 'frente', times: 3 }, { cmd: 'entregar', times: 1 }], repeat: 1 },
            hint: '',
            explanation: '',
          },
        ],
        success: '',
      };
    case 'natal-fabrica':
      return {
        ...head,
        ...about,
        machines: [
          {
            id: 'm1',
            ask: '',
            examples: [
              { input: 1, output: 2 },
              { input: 2, output: 4 },
            ],
            palette: ['x2', '+1'],
            slots: 1,
            hint: '',
            explanation: '',
          },
        ],
        success: '',
      };
    case 'natal-pisca':
      return {
        ...head,
        ...about,
        puzzles: [
          {
            id: 'p1',
            steps: 6,
            bulbs: [{ id: 'l1', color: 'vermelho', rule: { every: 2, offset: 0 } }],
            choices: [
              { every: 2, offset: 0 },
              { every: 2, offset: 1 },
            ],
            hint: '',
            explanation: '',
          },
        ],
        success: '',
      };
    case 'natal-lista':
      return {
        ...head,
        ...about,
        table: {
          name: 'criancas',
          columns: [
            { id: 'nome', label: 'nome', kind: 'text' },
            { id: 'idade', label: 'idade', kind: 'number' },
          ],
          rows: [
            { id: 'r1', cells: { nome: 'Ana', idade: 7 } },
            { id: 'r2', cells: { nome: 'Bia', idade: 9 } },
          ],
        },
        queries: [{ id: 'q1', ask: '', target: ['r1'], maxConds: 1, hint: '', explanation: '' }],
        success: '',
      };
    case 'natal-rota':
      return {
        ...head,
        ...about,
        maps: [
          {
            id: 'm1',
            nodes: [
              { id: 'polo', label: 'Polo Norte', x: 50, y: 10 },
              { id: 'a', label: '', x: 20, y: 80 },
              { id: 'b', label: '', x: 80, y: 80 },
            ],
            edges: [
              { a: 'polo', b: 'a', km: 5 },
              { a: 'a', b: 'b', km: 5 },
              { a: 'b', b: 'polo', km: 5 },
            ],
            hint: '',
            explanation: '',
          },
        ],
        success: '',
      };
    case 'natal-meias':
      return { ...head, ...about, programs: [{ id: 'p1', lines: ['ana = 1', 'leo = ana + 1'], hint: '', explanation: '' }], success: '' };
    case 'natal-esteira':
      return {
        ...head,
        ...about,
        belts: [
          {
            id: 'b1',
            rules: [
              { when: { field: 'peso', op: '>', value: 5 }, to: 'deposito' },
              { when: null, to: 'treno' },
            ],
            chutes: [
              { id: 'treno', label: 'Trenó' },
              { id: 'deposito', label: 'Depósito' },
            ],
            gifts: [
              { id: 'g1', color: 'vermelho', size: 'M', weight: 3, fragile: false },
              { id: 'g2', color: 'verde', size: 'G', weight: 8, fragile: false },
            ],
            hint: '',
            explanation: '',
          },
        ],
        success: '',
      };
    case 'natal-prateleira':
      return {
        ...head,
        ...about,
        programs: [{ id: 'p1', lines: ['brinquedos = ["urso"]', 'brinquedos.append("bola")'], box: ['urso', 'bola'], hint: '', explanation: '' }],
        success: '',
      };
    case 'natal-biscoitos':
      return {
        ...head,
        ...about,
        mysteries: [
          {
            id: 'm1',
            suspects: [
              { id: 'a', name: '', kind: 'duende' },
              { id: 'b', name: '', kind: 'rena' },
              { id: 'c', name: '', kind: 'gato' },
            ],
            statements: [
              { by: 'a', claim: { not: 'a' } },
              { by: 'b', claim: { not: 'b' } },
            ],
            liars: 0,
            hint: '',
            explanation: '',
          },
        ],
        success: '',
      };
    case 'natal-golpe':
      return {
        ...head,
        ...about,
        cases: [
          { id: 'c1', channel: 'sms', from: '', message: '', url: 'https://loja.com.br/natal', official: 'loja.com.br', hint: '', explanation: '' },
        ],
        success: '',
      };
    case 'natal-sueter':
      return {
        ...head,
        ...about,
        sweaters: [{ id: 's1', name: '', palette: ['B', 'V'], rows: ['3B', '1B 1V 1B', '3B'], hint: '', explanation: '' }],
        success: '',
      };
    case 'natal-saco':
      return {
        ...head,
        ...about,
        sacks: [
          {
            id: 's1',
            capacity: 5,
            gifts: [
              { id: 'g1', name: '', icon: 'bola', weight: 3, joy: 5 },
              { id: 'g2', name: '', icon: 'livro', weight: 2, joy: 3 },
              { id: 'g3', name: '', icon: 'urso', weight: 4, joy: 6 },
            ],
            hint: '',
            explanation: '',
          },
        ],
        success: '',
      };
    case 'natal-batalha':
      return {
        ...head,
        ...about,
        energy: 3,
        skills: ['raio', 'antivirus', 'firewall'],
        battles: [
          {
            id: 'b1',
            place: 'oficina',
            enemies: ['verme'],
            intro: [{ who: 'kivo', text: '' }],
            outro: [{ who: 'noel', text: '' }],
            hint: '',
            explanation: '',
          },
        ],
        success: '',
      };
    case 'natal-defesa':
      return {
        ...head,
        ...about,
        cookies: 10,
        lives: 5,
        ammo: ['bola', 'sino'],
        conds: ['rapido'],
        priorities: ['primeiro'],
        map: {
          path: [
            [0, 2],
            [1, 2],
            [2, 2],
            [3, 2],
            [4, 2],
            [5, 2],
            [6, 2],
          ],
          slots: [
            [2, 1],
            [4, 3],
          ],
        },
        waves: [['boneco', 'pinguim', 'boneco']],
        intro: [{ who: 'kivo', text: '' }],
        outro: [{ who: 'noel', text: '' }],
        hint: '',
        explanation: '',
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

// ── Escolas e pagamentos ─────────────────────────────────────────────

export const orgSchema = z.object({
  name: z.string().trim().min(2, 'Dê o nome da escola (2 letras ou mais).').max(120, 'Use até 120 caracteres.'),
  kind: z.enum(['school', 'company'], 'Escolha o tipo.'),
  plan_id: z.enum(['pro', 'high', 'max'], 'Escolha o plano.'),
  seats: z.coerce.number('Diga quantas vagas.').int('Use um número inteiro.').min(1, 'Pelo menos 1 vaga.').max(100_000, 'No máximo 100.000 vagas.'),
  contact_email: z
    .string()
    .trim()
    .max(254)
    .transform((v) => v || undefined)
    .pipe(z.email('Confira o e-mail.').optional()),
});

export const orgActivateSchema = z.object({
  months: z.coerce.number('Diga quantos meses.').int('Use um número inteiro.').min(1, 'Pelo menos 1 mês.').max(36, 'No máximo 36 meses.'),
  note: z.string().trim().min(3, 'Diga como foi pago (ex.: transferência, nota de empenho nº …).').max(200, 'Use até 200 caracteres.'),
});

export const orgCheckoutSchema = z.object({
  months: z.coerce.number('Diga quantos meses.').int('Use um número inteiro.').min(1, 'Pelo menos 1 mês.').max(24, 'No máximo 24 meses.'),
});

export const ORG_REQUEST_STATUSES = ['new', 'contacted', 'closed'] as const;

/** Lê os campos de um formulário como texto (o que não veio fica vazio). */
export const formValues = (form: FormData, fields: readonly string[]) =>
  Object.fromEntries(fields.map((field) => [field, String(form.get(field) ?? '')]));
