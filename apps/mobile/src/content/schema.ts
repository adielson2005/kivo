/**
 * O formato que cada item do catálogo precisa ter para o app conseguir mostrar.
 *
 * O conteúdo publicado no painel chega pelo servidor. Antes de usar, o app confere aqui se
 * o item tem o que as telas leem — item fora do formato é ignorado (vale o que veio com o
 * app). A API aplica AS MESMAS regras ao salvar (services/api/src/kivo_api/content_schema.py),
 * para o painel avisar quem está editando; os dois lados passam pelos mesmos casos de teste
 * (services/api/tests/content_cases.json). Mudou uma regra aqui? Mude lá também.
 *
 * As regras garantem o formato (o app nunca quebra); se o texto está bom, quem diz é a revisão.
 */

import { ENEMY_KINDS, MAX_ENERGY, MAX_LINES, MAX_START_ENEMIES, MIN_ENERGY, PLACES, SKILLS, SPEAKERS } from '../domain/games/natal/batalha';
import { culprits, type Mystery, SUSPECT_KINDS } from '../domain/games/natal/biscoitos';
import {
  AMMO,
  type Cell as DefenseCell,
  CONDS,
  FOE_INFO,
  type FoeKind,
  FOES,
  mapProblem,
  MAX_COOKIES,
  MAX_LIVES,
  MAX_WAVE_FOES,
  MAX_WAVES,
  PRIORITIES,
  TOWER_COST,
} from '../domain/games/natal/defesa';
import { GIFT_COLORS, GIFT_SIZES, type GiftColor, type GiftSize, MAX_WEIGHT as MAX_BELT_WEIGHT } from '../domain/games/natal/esteira';
import { findOps, isOp, type MachineExample, MAX_SLOTS } from '../domain/games/natal/fabrica';
import { LINK_CHANNELS, parseLink, validOfficial } from '../domain/games/natal/golpe';
import { findFilter, type ListTable } from '../domain/games/natal/lista';
import { execute, MAX_CANDIES, MAX_VARS, MIN_VARS } from '../domain/games/natal/meias';
import {
  BULB_COLORS,
  type BlinkRule,
  MAX_STEPS as MAX_BLINK_STEPS,
  MIN_STEPS as MIN_BLINK_STEPS,
  samePattern,
  validRule,
} from '../domain/games/natal/pisca';
import { isToy, MAX_SHELF, runList } from '../domain/games/natal/prateleira';
import { bestTour, MAX_NODES as MAX_ROUTE_NODES, MIN_NODES as MIN_ROUTE_NODES, type RouteMap } from '../domain/games/natal/rota';
import { GIFT_ICONS, MAX_CAPACITY, MAX_GIFT_WEIGHT, MAX_GIFTS as MAX_SACK_GIFTS, MAX_JOY, MIN_GIFTS as MIN_SACK_GIFTS } from '../domain/games/natal/saco';
import { decodeRow, isYarn, MAX_SIZE as SWEATER_MAX, MIN_SIZE as SWEATER_MIN } from '../domain/games/natal/sueter';
import { DIRS as SLEIGH_DIRS, type Dir, fly, MAX_GRID as SLEIGH_GRID, MAX_REPEAT, MAX_TIMES, type Pose, SLEIGH_CMDS, type SleighCmd, type SleighProgram } from '../domain/games/natal/treno';

export type ContentKind = 'lesson' | 'assessment' | 'game_level' | 'term' | 'profession' | 'quick_challenge';

export const CONTENT_KINDS: readonly ContentKind[] = [
  'lesson',
  'assessment',
  'game_level',
  'term',
  'profession',
  'quick_challenge',
];

/** Jogos com fases jogáveis (o id da fase no catálogo é `jogo:fase`). */
export const PLAYABLE_GAMES = [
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
] as const;
export type PlayableGame = (typeof PLAYABLE_GAMES)[number];

export const MAX_LEVEL_XP = 50;
export const MAX_LIGHTNING_QUESTIONS = 50;

const LEVELS = ['Básico', 'Intermediário', 'Avançado'];
const CODE_LANGS = ['python', 'javascript', 'sql', 'pseudo'];
const SCENES = ['path', 'blocks', 'careers', 'coffee', 'boxes', 'umbrella', 'checkpoint', 'computer', 'scoreboard', 'fork'];
const TERM_CATEGORIES = [
  'Programação',
  'Hardware',
  'Redes',
  'Inteligência artificial',
  'Segurança',
  'Cloud',
  'Banco de dados',
  'UX/UI',
  'Infraestrutura',
];
const AREAS = ['dev', 'ai', 'security', 'infra', 'other'];
const MODULE_KINDS = ['lesson', 'game', 'project', 'assessment'];
const BUG_KINDS = ['Sintaxe', 'Lógica', 'Código de IA'];
/** Para onde o botão "continuar" de uma aula pode levar. */
const NEXT_PATHS = ['/game/algorithm', '/game/bug-hunt', '/game/complete-code', '/game/memory', '/game/lightning', '/game/database', '/game/binary', '/game/trace',
  '/game/gates',
  '/game/guess',
  '/game/sort',
  '/game/pattern',
  '/game/robot',
  '/game/hanoi',
  '/game/graph',
  '/game/cipher',
  '/game/rgb',
  '/game/detective',
  '/game/network',
  '/game/ui-builder',
  '/game/ai-review',
  '/game/password',
  '/game/phishing',
  '/game/stack',
  '/game/flow',
  '/game/pixels',
  '/game/terminal',
  '/game/types',
  '/game/bst',
  '/game/states',
  '/game/natal-treno',
  '/game/natal-fabrica',
  '/game/natal-pisca',
  '/game/natal-lista',
  '/game/natal-rota',
  '/game/natal-meias',
  '/game/natal-esteira',
  '/game/natal-prateleira',
  '/game/natal-biscoitos',
  '/game/natal-golpe',
  '/game/natal-sueter',
  '/game/natal-saco',
  '/game/natal-batalha',
  '/game/natal-defesa',
  '/dictionary',
];
const NEXT_ROUTES = ['/lesson/[id]', '/dictionary/[id]', '/roadmap/[id]', '/career/[id]'];
const BLANK = /\{\{(\d+)\}\}/g;

type Obj = Record<string, unknown>;

const isObj = (value: unknown): value is Obj => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const isInt = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value);

/** Junta os problemas encontrados, pelo caminho do campo (ex.: "data.steps.2.options"). */
class Check {
  readonly errors: string[] = [];

  fail(path: string): false {
    if (!this.errors.includes(path)) this.errors.push(path);
    return false;
  }

  /** Texto obrigatório (não vazio). */
  text(o: Obj, key: string, path: string): boolean {
    return isText(o[key]) || this.fail(`${path}.${key}`);
  }

  /** Texto que pode ficar vazio, mas precisa existir. */
  str(o: Obj, key: string, path: string): boolean {
    return typeof o[key] === 'string' || this.fail(`${path}.${key}`);
  }

  optStr(o: Obj, key: string, path: string): boolean {
    return o[key] === undefined || typeof o[key] === 'string' || this.fail(`${path}.${key}`);
  }

  optBool(o: Obj, key: string, path: string): boolean {
    return o[key] === undefined || typeof o[key] === 'boolean' || this.fail(`${path}.${key}`);
  }

  oneOf(o: Obj, key: string, path: string, allowed: readonly unknown[]): boolean {
    return allowed.includes(o[key]) || this.fail(`${path}.${key}`);
  }

  optOneOf(o: Obj, key: string, path: string, allowed: readonly unknown[]): boolean {
    return o[key] === undefined || this.oneOf(o, key, path, allowed);
  }

  /** Lista de textos, com pelo menos `min` itens. */
  strings(o: Obj, key: string, path: string, min = 0): boolean {
    const value = o[key];
    const ok = Array.isArray(value) && value.length >= min && value.every((item) => typeof item === 'string');
    return ok || this.fail(`${path}.${key}`);
  }

  /** Lista de objetos com pelo menos `min` itens; devolve os itens para conferir um a um. */
  list(o: Obj, key: string, path: string, min = 0): Obj[] | null {
    const value = o[key];
    if (!Array.isArray(value) || value.length < min || !value.every(isObj)) {
      this.fail(`${path}.${key}`);
      return null;
    }
    return value as Obj[];
  }

  /** Itens com `id` de texto, sem repetir. Devolve os ids (ou null se algum estiver errado). */
  ids(items: Obj[], path: string): string[] | null {
    const ids: string[] = [];
    let ok = true;
    items.forEach((item, i) => {
      if (!isText(item.id) || ids.includes(item.id)) ok = this.fail(`${path}.${i}.id`);
      else ids.push(item.id);
    });
    return ok ? ids : null;
  }
}

function checkId(c: Check, data: Obj, expected: string) {
  // O id do item é o do catálogo. Se vier repetido dentro dos dados, precisa ser o mesmo.
  if (data.id !== undefined && data.id !== expected) c.fail('data.id');
}

function checkCode(c: Check, value: unknown, path: string) {
  if (!isObj(value)) return void c.fail(path);
  c.oneOf(value, 'lang', path, CODE_LANGS);
  c.strings(value, 'lines', path, 1);
}

/** Alternativas de uma pergunta: pelo menos duas, e a resposta certa é uma delas. */
function checkOptions(c: Check, o: Obj, path: string) {
  const options = c.list(o, 'options', path, 2);
  if (!options) return;
  options.forEach((option, i) => c.text(option, 'text', `${path}.options.${i}`));
  const ids = c.ids(options, `${path}.options`);
  if (ids && !ids.includes(o.correct as string)) c.fail(`${path}.correct`);
}

function checkStep(c: Check, step: Obj, path: string) {
  c.optStr(step, 'say', path);
  switch (step.kind) {
    case 'intro':
      c.text(step, 'objective', path);
      c.strings(step, 'outline', path);
      c.optOneOf(step, 'art', path, SCENES);
      break;
    case 'explain':
      c.str(step, 'eyebrow', path);
      c.text(step, 'title', path);
      c.text(step, 'body', path);
      c.optStr(step, 'technical', path);
      c.optStr(step, 'analogy', path);
      c.optOneOf(step, 'art', path, SCENES);
      break;
    case 'steps':
      c.str(step, 'eyebrow', path);
      c.text(step, 'title', path);
      c.strings(step, 'steps', path, 1);
      c.str(step, 'caption', path);
      c.optOneOf(step, 'art', path, SCENES);
      break;
    case 'code':
      c.str(step, 'eyebrow', path);
      c.text(step, 'title', path);
      c.str(step, 'body', path);
      c.oneOf(step, 'lang', path, CODE_LANGS);
      c.strings(step, 'lines', path, 1);
      break;
    case 'choice':
      c.str(step, 'eyebrow', path);
      c.text(step, 'question', path);
      if (step.code !== undefined) checkCode(c, step.code, `${path}.code`);
      checkOptions(c, step, path);
      if (Array.isArray(step.options)) {
        step.options.forEach((option, i) => isObj(option) && c.optStr(option, 'feedback', `${path}.options.${i}`));
      }
      c.str(step, 'explanation', path);
      c.optStr(step, 'hint', path);
      c.text(step, 'conceptId', path);
      break;
    case 'truefalse':
      c.str(step, 'eyebrow', path);
      c.text(step, 'statement', path);
      if (typeof step.answer !== 'boolean') c.fail(`${path}.answer`);
      c.str(step, 'explanation', path);
      c.optStr(step, 'hint', path);
      c.text(step, 'conceptId', path);
      break;
    case 'order': {
      c.str(step, 'eyebrow', path);
      c.text(step, 'prompt', path);
      const items = c.list(step, 'items', path, 2);
      if (items) {
        items.forEach((item, i) => {
          c.text(item, 'text', `${path}.items.${i}`);
          c.optOneOf(item, 'indent', `${path}.items.${i}`, [0, 1]);
        });
        const ids = c.ids(items, `${path}.items`);
        // A resposta usa todos os itens, cada um uma vez.
        if (ids && c.strings(step, 'solution', path) && !samePieces(step.solution as string[], ids)) {
          c.fail(`${path}.solution`);
        }
      }
      c.str(step, 'explanation', path);
      c.optStr(step, 'hint', path);
      c.text(step, 'conceptId', path);
      break;
    }
    case 'summary':
      c.strings(step, 'points', path);
      c.str(step, 'whereToUse', path);
      break;
    default:
      c.fail(`${path}.kind`);
  }
}

/** As duas listas têm as mesmas peças, na mesma quantidade (a ordem pode mudar). */
function samePieces(a: string[], b: string[]) {
  return a.length === b.length && [...a].sort().join('\n') === [...b].sort().join('\n');
}

function checkNext(c: Check, next: unknown) {
  if (!isObj(next)) return void c.fail('data.next');
  c.text(next, 'label', 'data.next');
  const href = next.href;
  const ok =
    typeof href === 'string'
      ? NEXT_PATHS.includes(href)
      : isObj(href) && NEXT_ROUTES.includes(href.pathname as string) && isObj(href.params) && isText(href.params.id);
  if (!ok) c.fail('data.next.href');
}

function checkLesson(c: Check, kind: 'lesson' | 'assessment', data: Obj) {
  c.text(data, 'title', 'data');
  c.str(data, 'subtitle', 'data');
  if (!(typeof data.minutes === 'number' && data.minutes >= 1)) c.fail('data.minutes');
  c.oneOf(data, 'level', 'data', LEVELS);
  c.oneOf(data, 'kind', 'data', [kind]);
  const ratio = data.passRatio;
  if (kind === 'assessment' ? !isRatio(ratio) : ratio !== undefined && !isRatio(ratio)) c.fail('data.passRatio');
  c.optStr(data, 'assessmentId', 'data');
  const steps = c.list(data, 'steps', 'data', 1);
  steps?.forEach((step, i) => checkStep(c, step, `data.steps.${i}`));
  if (data.next !== undefined) checkNext(c, data.next);
}

const isRatio = (value: unknown) => typeof value === 'number' && value > 0 && value <= 1;

function checkAlgorithm(c: Check, data: Obj) {
  c.str(data, 'concept', 'data');
  c.text(data, 'conceptId', 'data');
  c.str(data, 'story', 'data');
  c.oneOf(data, 'lang', 'data', CODE_LANGS);
  c.str(data, 'success', 'data');
  const blocks = c.list(data, 'blocks', 'data', 2);
  if (!blocks) return;
  blocks.forEach((block, i) => {
    c.text(block, 'text', `data.blocks.${i}`);
    c.str(block, 'hint', `data.blocks.${i}`);
    c.optOneOf(block, 'indent', `data.blocks.${i}`, [0, 1]);
    c.optBool(block, 'distractor', `data.blocks.${i}`);
  });
  const ids = c.ids(blocks, 'data.blocks');
  if (!ids || !c.strings(data, 'solution', 'data', 1)) return;
  // A solução usa todos os blocos que fazem parte do algoritmo (os distratores ficam de fora).
  const real = blocks.filter((block) => block.distractor !== true).map((block) => block.id as string);
  const solution = data.solution as string[];
  if (!samePieces(solution, real)) c.fail('data.solution');
  if (data.rules === undefined) return;
  const rules = c.list(data, 'rules', 'data');
  rules?.forEach((rule, i) => {
    if (!solution.includes(rule.before as string)) c.fail(`data.rules.${i}.before`);
    if (!solution.includes(rule.after as string)) c.fail(`data.rules.${i}.after`);
    c.str(rule, 'why', `data.rules.${i}`);
  });
}

function checkBugHunt(c: Check, data: Obj) {
  c.oneOf(data, 'lang', 'data', CODE_LANGS);
  c.str(data, 'goal', 'data');
  c.str(data, 'concept', 'data');
  c.text(data, 'conceptId', 'data');
  c.oneOf(data, 'kind', 'data', BUG_KINDS);
  c.str(data, 'explanation', 'data');
  c.optBool(data, 'aiGenerated', 'data');
  c.strings(data, 'hints', 'data', 1);
  if (c.strings(data, 'lines', 'data', 1)) {
    const lines = data.lines as string[];
    if (!(isInt(data.bugLine) && data.bugLine >= 0 && data.bugLine < lines.length)) c.fail('data.bugLine');
  }
  const fixes = c.list(data, 'fixes', 'data', 2);
  if (!fixes) return;
  fixes.forEach((fix, i) => {
    c.str(fix, 'line', `data.fixes.${i}`);
    c.str(fix, 'why', `data.fixes.${i}`);
    c.optBool(fix, 'correct', `data.fixes.${i}`);
  });
  c.ids(fixes, 'data.fixes');
  // Exatamente uma correção certa.
  if (fixes.filter((fix) => fix.correct === true).length !== 1) c.fail('data.fixes');
}

function checkCompleteCode(c: Check, data: Obj) {
  c.str(data, 'concept', 'data');
  c.text(data, 'conceptId', 'data');
  c.str(data, 'story', 'data');
  c.oneOf(data, 'lang', 'data', CODE_LANGS);
  c.str(data, 'hint', 'data');
  c.str(data, 'success', 'data');
  const linesOk = c.strings(data, 'lines', 'data', 1);
  const answersOk = c.strings(data, 'answers', 'data', 1);
  const bankOk = c.strings(data, 'bank', 'data', 1);
  if (!linesOk || !answersOk) return;
  const answers = data.answers as string[];
  if (answers.some((answer) => answer === '')) c.fail('data.answers');
  // Cada lacuna {{n}} aparece uma vez, e há uma resposta para cada uma.
  const blanks = (data.lines as string[]).flatMap((line) => [...line.matchAll(BLANK)].map((m) => Number(m[1])));
  const expected = answers.map((_, i) => i);
  if (blanks.length !== expected.length || [...blanks].sort((a, b) => a - b).join() !== expected.join()) {
    c.fail('data.lines');
  }
  // O banco de peças tem todas as respostas (cada peça é usada uma vez).
  if (bankOk) {
    const bank = [...(data.bank as string[])];
    for (const answer of answers) {
      const at = bank.indexOf(answer);
      if (at < 0) {
        c.fail('data.bank');
        break;
      }
      bank.splice(at, 1);
    }
  }
}

function checkMemory(c: Check, data: Obj) {
  c.str(data, 'concept', 'data');
  c.text(data, 'conceptId', 'data');
  c.str(data, 'story', 'data');
  c.str(data, 'success', 'data');
  const pairs = c.list(data, 'pairs', 'data', 2);
  if (!pairs) return;
  pairs.forEach((pair, i) => {
    c.text(pair, 'term', `data.pairs.${i}`);
    c.text(pair, 'meaning', `data.pairs.${i}`);
    c.optStr(pair, 'termId', `data.pairs.${i}`);
  });
  c.ids(pairs, 'data.pairs');
}

function checkLightning(c: Check, data: Obj) {
  c.str(data, 'concept', 'data');
  c.str(data, 'story', 'data');
  const questions = c.list(data, 'questions', 'data', 1);
  if (!questions) return;
  if (questions.length > MAX_LIGHTNING_QUESTIONS) c.fail('data.questions');
  questions.forEach((question, i) => {
    const path = `data.questions.${i}`;
    c.text(question, 'prompt', path);
    if (question.code !== undefined) checkCode(c, question.code, `${path}.code`);
    checkOptions(c, question, path);
    c.str(question, 'explanation', path);
    c.text(question, 'conceptId', path);
  });
  c.ids(questions, 'data.questions');
}

function checkDatabase(c: Check, data: Obj) {
  c.str(data, 'concept', 'data');
  c.text(data, 'conceptId', 'data');
  c.str(data, 'story', 'data');
  c.str(data, 'success', 'data');
  const table = data.table;
  let rowIds: string[] | null = null;
  if (!isObj(table)) c.fail('data.table');
  else {
    c.text(table, 'name', 'data.table');
    const columnsOk = c.strings(table, 'columns', 'data.table', 1);
    const rows = c.list(table, 'rows', 'data.table', 1);
    if (rows) {
      rows.forEach((row, i) => {
        const ok = Array.isArray(row.cells) && row.cells.every((cell) => typeof cell === 'string');
        // Cada linha tem uma célula por coluna.
        if (!ok || (columnsOk && (row.cells as string[]).length !== (table.columns as string[]).length)) {
          c.fail(`data.table.rows.${i}.cells`);
        }
      });
      rowIds = c.ids(rows, 'data.table.rows');
    }
  }
  const queries = c.list(data, 'queries', 'data', 1);
  if (!queries) return;
  queries.forEach((query, i) => {
    const path = `data.queries.${i}`;
    c.text(query, 'ask', path);
    c.text(query, 'sql', path);
    c.str(query, 'hint', path);
    c.str(query, 'explanation', path);
    // As linhas da resposta existem na tabela, sem repetir (a resposta pode ser vazia).
    const rows = query.rows;
    const ok =
      Array.isArray(rows) &&
      rows.every((id) => typeof id === 'string' && (rowIds === null || rowIds.includes(id))) &&
      new Set(rows).size === rows.length;
    if (!ok) c.fail(`${path}.rows`);
  });
  c.ids(queries, 'data.queries');
}

/** Maior fileira de lâmpadas do jogo Código Binário (um byte). */
const MAX_BITS = 8;

function checkBinary(c: Check, data: Obj) {
  c.str(data, 'concept', 'data');
  c.text(data, 'conceptId', 'data');
  c.str(data, 'story', 'data');
  c.str(data, 'success', 'data');
  const bits = data.bits;
  const bitsOk = isInt(bits) && bits >= 1 && bits <= MAX_BITS;
  if (!bitsOk) c.fail('data.bits');
  const targets = c.list(data, 'targets', 'data', 1);
  if (!targets) return;
  targets.forEach((target, i) => {
    const path = `data.targets.${i}`;
    // O número cabe nas lâmpadas da fase (de 0 até todas acesas).
    const value = target.value;
    if (!(isInt(value) && value >= 0 && (!bitsOk || value < 2 ** (bits as number)))) c.fail(`${path}.value`);
    c.str(target, 'hint', path);
    c.str(target, 'explanation', path);
  });
  c.ids(targets, 'data.targets');
}

function checkTrace(c: Check, data: Obj) {
  c.str(data, 'concept', 'data');
  c.text(data, 'conceptId', 'data');
  c.str(data, 'story', 'data');
  c.str(data, 'success', 'data');
  const questions = c.list(data, 'questions', 'data', 1);
  if (!questions) return;
  questions.forEach((question, i) => {
    const path = `data.questions.${i}`;
    checkCode(c, question.code, `${path}.code`);
    c.text(question, 'ask', path);
    checkOptions(c, question, path);
    c.str(question, 'hint', path);
    c.strings(question, 'steps', path);
    c.str(question, 'explanation', path);
  });
  c.ids(questions, 'data.questions');
}

/** A abertura das fases dos jogos de lógica: conceito, história e fecho. */
function checkAbout(c: Check, data: Obj) {
  c.str(data, 'concept', 'data');
  c.text(data, 'conceptId', 'data');
  c.str(data, 'story', 'data');
  c.str(data, 'success', 'data');
}

const isIntIn = (value: unknown, min: number, max: number): value is number => isInt(value) && value >= min && value <= max;

/** Lista de desafios com id único; cada um passa por `each`. */
function checkItems(c: Check, data: Obj, key: string, each: (item: Obj, path: string) => void) {
  const items = c.list(data, key, 'data', 1);
  if (!items) return;
  items.forEach((item, i) => each(item, `data.${key}.${i}`));
  c.ids(items, `data.${key}`);
}

const GATE_OPS = ['AND', 'OR', 'XOR', 'NOT'];
const MAX_GATE_INPUTS = 3;
const MAX_GATE_DEPTH = 3;

/** Expressão de portas: entrada conhecida, ou porta com o número certo de entradas. */
function gateExprOk(expr: unknown, inputs: readonly string[], depth = 0): boolean {
  if (typeof expr === 'string') return inputs.includes(expr);
  if (!isObj(expr) || depth >= MAX_GATE_DEPTH || !GATE_OPS.includes(expr.op as string) || !Array.isArray(expr.args)) return false;
  const arity = expr.op === 'NOT' ? 1 : 2;
  return expr.args.length === arity && expr.args.every((arg) => gateExprOk(arg, inputs, depth + 1));
}

function gateValue(expr: unknown, values: Record<string, boolean>): boolean {
  if (typeof expr === 'string') return values[expr] === true;
  const e = expr as { op: string; args: unknown[] };
  const [a = false, b = false] = e.args.map((arg) => gateValue(arg, values));
  return e.op === 'AND' ? a && b : e.op === 'OR' ? a || b : e.op === 'XOR' ? a !== b : !a;
}

function checkGates(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'puzzles', (p, path) => {
    const names = p.inputs;
    const namesOk =
      Array.isArray(names) &&
      names.length >= 1 &&
      names.length <= MAX_GATE_INPUTS &&
      names.every(isText) &&
      new Set(names).size === names.length;
    if (!namesOk) c.fail(`${path}.inputs`);
    if (typeof p.want !== 'boolean') c.fail(`${path}.want`);
    if (!namesOk || !gateExprOk(p.expr, names as string[])) c.fail(`${path}.expr`);
    else if (typeof p.want === 'boolean') {
      // Precisa existir um jeito de ligar os interruptores que deixa a saída como pedido.
      const inputs = names as string[];
      const reachable = Array.from({ length: 2 ** inputs.length }, (_, n) =>
        gateValue(p.expr, Object.fromEntries(inputs.map((name, i) => [name, ((n >> i) & 1) === 1]))),
      ).includes(p.want);
      if (!reachable) c.fail(`${path}.want`);
    }
    c.str(p, 'hint', path);
    c.str(p, 'explanation', path);
  });
}

const GUESS_LIMIT = 1000;
const MAX_GUESS_TRIES = 20;

function checkGuess(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'rounds', (r, path) => {
    const rangeOk = isIntIn(r.min, 0, GUESS_LIMIT) && isIntIn(r.max, 0, GUESS_LIMIT) && r.min < r.max;
    if (!rangeOk) c.fail(`${path}.max`);
    if (!(isInt(r.secret) && (!rangeOk || (r.secret >= (r.min as number) && r.secret <= (r.max as number))))) c.fail(`${path}.secret`);
    // O limite de chutes precisa dar para a busca binária (chutar sempre no meio).
    const least = rangeOk ? Math.ceil(Math.log2((r.max as number) - (r.min as number) + 1)) : 1;
    if (!isIntIn(r.maxTries, least, MAX_GUESS_TRIES)) c.fail(`${path}.maxTries`);
    c.str(r, 'explanation', path);
  });
}

const MIN_SORT = 3;
const MAX_SORT = 7;

function checkSort(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'rounds', (r, path) => {
    const v = r.values;
    const ok =
      Array.isArray(v) &&
      v.length >= MIN_SORT &&
      v.length <= MAX_SORT &&
      v.every((n) => isIntIn(n, 0, 999)) &&
      new Set(v).size === v.length &&
      // Já em ordem não é desafio.
      v.some((n, i) => i > 0 && (v[i - 1] as number) > (n as number));
    if (!ok) c.fail(`${path}.values`);
    c.str(r, 'explanation', path);
  });
}

function checkPattern(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'questions', (q, path) => {
    const seq = q.sequence;
    if (!(Array.isArray(seq) && seq.length >= 3 && seq.every(isText))) c.fail(`${path}.sequence`);
    checkOptions(c, q, path);
    c.str(q, 'hint', path);
    c.str(q, 'explanation', path);
  });
}

const DIRS = ['N', 'E', 'S', 'W'];
const MAX_GRID = 6;
const MAX_BLOCKS = 12;
type Cell = { x: number; y: number };

/** Menor programa do robô até a chegada (busca em largura), ou null se não há caminho. */
function robotShortest(cols: number, rows: number, start: Cell & { dir: string }, goal: Cell, walls: Cell[]): number | null {
  const step: Record<string, Cell> = { N: { x: 0, y: -1 }, E: { x: 1, y: 0 }, S: { x: 0, y: 1 }, W: { x: -1, y: 0 } };
  const free = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows && !walls.some((w) => w.x === x && w.y === y);
  const key = (p: { x: number; y: number; dir: string }) => `${p.x},${p.y},${p.dir}`;
  const seen = new Set([key(start)]);
  let frontier = [start];
  for (let depth = 0; frontier.length > 0; depth++) {
    if (frontier.some((p) => p.x === goal.x && p.y === goal.y)) return depth;
    const next: (Cell & { dir: string })[] = [];
    for (const p of frontier) {
      const i = DIRS.indexOf(p.dir);
      const moves = [
        { ...p, dir: DIRS[(i + 3) % 4]! },
        { ...p, dir: DIRS[(i + 1) % 4]! },
      ];
      const ahead = step[p.dir] ?? { x: 0, y: 0 };
      const ax = p.x + ahead.x;
      const ay = p.y + ahead.y;
      if (free(ax, ay)) moves.push({ x: ax, y: ay, dir: p.dir });
      for (const m of moves) {
        if (seen.has(key(m))) continue;
        seen.add(key(m));
        next.push(m);
      }
    }
    frontier = next;
  }
  return null;
}

function checkRobot(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'maps', (m, path) => {
    const sizeOk = isIntIn(m.cols, 2, MAX_GRID) && isIntIn(m.rows, 2, MAX_GRID);
    if (!sizeOk) c.fail(`${path}.cols`);
    const inside = (v: unknown): v is Cell =>
      isObj(v) && sizeOk && isIntIn(v.x, 0, (m.cols as number) - 1) && isIntIn(v.y, 0, (m.rows as number) - 1);
    const start = m.start;
    const startOk = inside(start) && DIRS.includes((start as Obj).dir as string);
    if (!startOk) c.fail(`${path}.start`);
    const goalOk = inside(m.goal);
    if (!goalOk) c.fail(`${path}.goal`);
    const walls = m.walls;
    const same = (a: Cell, b: unknown) => isObj(b) && a.x === b.x && a.y === b.y;
    const wallsOk = Array.isArray(walls) && walls.every((w) => inside(w) && !same(w, start) && !same(w, m.goal));
    if (!wallsOk) c.fail(`${path}.walls`);
    const blocksOk = isIntIn(m.maxBlocks, 1, MAX_BLOCKS);
    if (!blocksOk) c.fail(`${path}.maxBlocks`);
    if (startOk && goalOk && wallsOk && blocksOk) {
      const s = start as Cell & { dir: string };
      if (same(s, m.goal)) c.fail(`${path}.goal`);
      else {
        // O programa mais curto até a chegada precisa caber no limite de blocos.
        const least = robotShortest(m.cols as number, m.rows as number, s, m.goal as Cell, walls as Cell[]);
        if (least === null || least > (m.maxBlocks as number)) c.fail(`${path}.maxBlocks`);
      }
    }
    c.str(m, 'hint', path);
    c.str(m, 'explanation', path);
  });
}

const MIN_DISCS = 2;
const MAX_DISCS = 6;

function checkHanoi(c: Check, data: Obj) {
  checkAbout(c, data);
  if (!isIntIn(data.discs, MIN_DISCS, MAX_DISCS)) c.fail('data.discs');
}

const MIN_NODES = 3;
const MAX_NODES = 8;
const MAX_COST = 99;

/** Menor custo entre dois pontos (Dijkstra), ou null se não há caminho. */
function cheapestPath(nodes: string[], edges: { from: string; to: string; cost: number }[], start: string, end: string): number | null {
  const dist = new Map(nodes.map((id) => [id, Infinity]));
  const done = new Set<string>();
  dist.set(start, 0);
  for (;;) {
    let here: string | null = null;
    for (const [id, d] of dist) if (!done.has(id) && d < Infinity && (here === null || d < dist.get(here)!)) here = id;
    if (here === null) return null;
    if (here === end) return dist.get(here)!;
    done.add(here);
    for (const e of edges) {
      const other = e.from === here ? e.to : e.to === here ? e.from : null;
      if (other !== null) dist.set(other, Math.min(dist.get(other)!, dist.get(here)! + e.cost));
    }
  }
}

function checkGraph(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'maps', (m, path) => {
    const nodes = c.list(m, 'nodes', path, MIN_NODES);
    let ids: string[] | null = null;
    if (nodes) {
      if (nodes.length > MAX_NODES) c.fail(`${path}.nodes`);
      nodes.forEach((n, i) => {
        c.text(n, 'label', `${path}.nodes.${i}`);
        if (!(isIntIn(n.x, 0, 100) && isIntIn(n.y, 0, 100))) c.fail(`${path}.nodes.${i}.x`);
      });
      ids = c.ids(nodes, `${path}.nodes`);
    }
    const edges = c.list(m, 'edges', path, 1);
    let edgesOk = !!edges;
    edges?.forEach((e, i) => {
      const ends = !!ids && ids.includes(e.from as string) && ids.includes(e.to as string) && e.from !== e.to;
      if (!ends) edgesOk = c.fail(`${path}.edges.${i}.to`);
      if (!isIntIn(e.cost, 1, MAX_COST)) edgesOk = c.fail(`${path}.edges.${i}.cost`);
    });
    const endsOk = !!ids && ids.includes(m.start as string) && ids.includes(m.end as string) && m.start !== m.end;
    if (!endsOk) c.fail(`${path}.end`);
    else if (edgesOk && cheapestPath(ids!, edges as { from: string; to: string; cost: number }[], m.start as string, m.end as string) === null) {
      // A chegada precisa ser alcançável a partir da largada.
      c.fail(`${path}.end`);
    }
    c.str(m, 'hint', path);
    c.str(m, 'explanation', path);
  });
}

function checkCipher(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'messages', (m, path) => {
    // Precisa ter pelo menos uma letra (depois de tirar acentos), senão não há o que cifrar.
    const plain = m.plain;
    const letters = isText(plain) && /[A-Z]/.test(plain.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase());
    if (!letters) c.fail(`${path}.plain`);
    if (!isIntIn(m.shift, 1, 25)) c.fail(`${path}.shift`);
    c.optBool(m, 'showKey', path);
    c.str(m, 'hint', path);
    c.str(m, 'explanation', path);
  });
}

const MAX_RGB_VALUES = 6;

function checkRgb(c: Check, data: Obj) {
  checkAbout(c, data);
  const v = data.values;
  const valuesOk =
    Array.isArray(v) &&
    v.length >= 2 &&
    v.length <= MAX_RGB_VALUES &&
    v.every((n) => isIntIn(n, 0, 255)) &&
    v.every((n, i) => i === 0 || (v[i - 1] as number) < (n as number));
  if (!valuesOk) c.fail('data.values');
  checkItems(c, data, 'targets', (t, path) => {
    c.text(t, 'name', path);
    const rgb = t.rgb;
    // Cada canal tem que ser uma das intensidades da fase, senão a cor não dá para formar.
    const ok = Array.isArray(rgb) && rgb.length === 3 && rgb.every((n) => isIntIn(n, 0, 255) && (!valuesOk || (v as number[]).includes(n)));
    if (!ok) c.fail(`${path}.rgb`);
    c.optBool(t, 'hexOnly', path);
    c.str(t, 'explanation', path);
  });
}

function checkDetective(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'cases', (k, path) => {
    c.text(k, 'ask', path);
    const logOk = c.strings(k, 'log', path, 2);
    if (!(isInt(k.line) && k.line >= 0 && (!logOk || k.line < (k.log as string[]).length))) c.fail(`${path}.line`);
    c.str(k, 'hint', path);
    c.str(k, 'explanation', path);
  });
}

const NET_KINDS = ['laptop', 'phone', 'printer', 'tv', 'server', 'office', 'internet'];

const isIp = (value: unknown): value is string =>
  typeof value === 'string' && value.split('.').length === 4 && value.split('.').every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255);

/** Começo de IP ("10.0.1.") ou `*` (qualquer outro). */
const isIpPrefix = (value: unknown): boolean => {
  if (value === '*') return true;
  if (typeof value !== 'string' || !value.endsWith('.')) return false;
  const parts = value.slice(0, -1).split('.');
  return parts.length <= 3 && parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255);
};

function checkNetwork(c: Check, data: Obj) {
  checkAbout(c, data);
  const targets = c.list(data, 'targets', 'data', 2);
  const ids = targets ? c.ids(targets, 'data.targets') : null;
  const ips: string[] = [];
  targets?.forEach((t, i) => {
    const path = `data.targets.${i}`;
    c.text(t, 'name', path);
    c.oneOf(t, 'kind', path, NET_KINDS);
    // IP é opcional (as saídas do roteador não têm), mas não repete.
    if (t.ip === undefined) return;
    if (!isIp(t.ip) || ips.includes(t.ip)) c.fail(`${path}.ip`);
    else ips.push(t.ip);
  });
  const routes = c.list(data, 'routes', 'data');
  routes?.forEach((r, i) => {
    if (!isIpPrefix(r.prefix)) c.fail(`data.routes.${i}.prefix`);
    if (!ids?.includes(r.to as string)) c.fail(`data.routes.${i}.to`);
  });
  const dns = c.list(data, 'dns', 'data');
  const names: string[] = [];
  dns?.forEach((d, i) => {
    // Nomes em minúsculas, sem repetir.
    if (!isText(d.name) || d.name !== d.name.trim().toLowerCase() || names.includes(d.name)) c.fail(`data.dns.${i}.name`);
    else names.push(d.name);
    if (!isIp(d.ip)) c.fail(`data.dns.${i}.ip`);
  });
  checkItems(c, data, 'packets', (p, path) => {
    c.str(p, 'what', path);
    c.str(p, 'hint', path);
    c.str(p, 'explanation', path);
    if (!isText(p.to)) return void c.fail(`${path}.to`);
    if (!targets || !ids || !routes || !dns) return;
    // Todo pacote precisa ter para onde ir: um aparelho com o IP, ou uma regra do roteador.
    const to = p.to.trim().toLowerCase();
    const ip = isIp(to) ? to : dns.find((d) => d.name === to)?.ip;
    const reaches =
      isIp(ip) &&
      (targets.some((t) => t.ip === ip) ||
        routes.some((r) => (r.prefix === '*' || (typeof r.prefix === 'string' && ip.startsWith(r.prefix))) && ids.includes(r.to as string)));
    if (!reaches) c.fail(`${path}.to`);
  });
}

const UI_BLOCKS = ['header', 'nav', 'title', 'text', 'image', 'list', 'input', 'button', 'link', 'footer'];
const MIN_UI_BLOCKS = 2;
const MAX_UI_BLOCKS = 8;
const MAX_UI_EXTRA = 4;

const uiBlocks = (value: unknown, min: number, max: number) =>
  Array.isArray(value) && value.length >= min && value.length <= max && value.every((b) => UI_BLOCKS.includes(b as string));

function checkUiBuilder(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'screens', (s, path) => {
    c.text(s, 'brief', path);
    if (!uiBlocks(s.target, MIN_UI_BLOCKS, MAX_UI_BLOCKS)) c.fail(`${path}.target`);
    if (!uiBlocks(s.extra, 0, MAX_UI_EXTRA)) c.fail(`${path}.extra`);
    c.optBool(s, 'sketch', path);
    c.str(s, 'hint', path);
    c.str(s, 'explanation', path);
  });
}

function checkAiReview(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'cases', (k, path) => {
    c.text(k, 'prompt', path);
    c.text(k, 'reply', path);
    if (k.code !== undefined) c.strings(k, 'code', path, 1);
    c.text(k, 'ask', path);
    checkOptions(c, k, path);
    c.str(k, 'hint', path);
    c.str(k, 'explanation', path);
  });
}

// ── Jogos 22 a 30 ─────────────────────────────────────────────────────────

function checkPassword(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'rounds', (r, path) => {
    c.text(r, 'ask', path);
    checkOptions(c, r, path);
    c.str(r, 'hint', path);
    c.str(r, 'explanation', path);
  });
}

const PHISHING_CHANNELS = ['email', 'sms', 'chat'];

function checkPhishing(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'messages', (m, path) => {
    c.oneOf(m, 'channel', path, PHISHING_CHANNELS);
    c.text(m, 'from', path);
    c.optStr(m, 'subject', path);
    c.text(m, 'body', path);
    c.optStr(m, 'link', path);
    if (typeof m.scam !== 'boolean') c.fail(`${path}.scam`);
    c.strings(m, 'clues', path, 1);
    c.str(m, 'hint', path);
    c.str(m, 'explanation', path);
  });
}

const STACK_MODES = ['pilha', 'fila'];
const MAX_STACK_OPS = 12;

/** O que sai da pilha (ou da fila), em ordem; `null` se tirar de um recipiente vazio. */
function stackOutputs(mode: unknown, ops: readonly string[]): string[] | null {
  const box: string[] = [];
  const out: string[] = [];
  for (const op of ops) {
    if (op !== '-') {
      box.push(op);
      continue;
    }
    const item = mode === 'pilha' ? box.pop() : box.shift();
    if (item === undefined) return null;
    out.push(item);
  }
  return out;
}

function checkStack(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'puzzles', (p, path) => {
    c.oneOf(p, 'mode', path, STACK_MODES);
    const ops = p.ops;
    const valid =
      Array.isArray(ops) &&
      ops.length >= 2 &&
      ops.length <= MAX_STACK_OPS &&
      ops.every((op) => typeof op === 'string' && (op === '-' || /^[A-Za-z0-9]{1,3}$/.test(op)));
    // Itens sem repetir (cada um é um botão), e pelo menos duas saídas para ordenar.
    const items = valid ? (ops as string[]).filter((op) => op !== '-') : [];
    const out = valid && new Set(items).size === items.length ? stackOutputs(p.mode, ops as string[]) : null;
    if (!out || out.length < 2) c.fail(`${path}.ops`);
    c.str(p, 'hint', path);
    c.str(p, 'explanation', path);
  });
}

const FLOW_KINDS = ['start', 'action', 'decision', 'end'];
const MAX_FLOW_NODES = 12;
const MAX_FLOW_STEPS = 20;

function checkFlow(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'charts', (chart, path) => {
    c.text(chart, 'input', path);
    const nodes = c.list(chart, 'nodes', path, 2);
    if (nodes && nodes.length > MAX_FLOW_NODES) c.fail(`${path}.nodes`);
    const ids = nodes ? c.ids(nodes, `${path}.nodes`) : null;
    nodes?.forEach((n, i) => {
      const at = `${path}.nodes.${i}`;
      c.oneOf(n, 'kind', at, FLOW_KINDS);
      c.text(n, 'text', at);
      const link = (key: string) => {
        if (!ids?.includes(n[key] as string)) c.fail(`${at}.${key}`);
      };
      if (n.kind === 'decision') {
        link('yes');
        link('no');
        if (typeof n.answer !== 'boolean') c.fail(`${at}.answer`);
      } else if (n.kind === 'start' || n.kind === 'action') link('next');
    });
    c.str(chart, 'hint', path);
    c.str(chart, 'explanation', path);
    if (!nodes || !ids) return;
    if (!ids.includes(chart.start as string)) return void c.fail(`${path}.start`);
    // Seguindo as respostas, o caminho chega a um fim e passa por pelo menos uma decisão.
    const byId = new Map(nodes.map((n) => [n.id as string, n]));
    let at = byId.get(chart.start as string);
    let steps = 0;
    let decisions = 0;
    while (at && at.kind !== 'end' && steps < MAX_FLOW_STEPS) {
      steps += 1;
      if (at.kind === 'decision') decisions += 1;
      at = byId.get((at.kind === 'decision' ? (at.answer ? at.yes : at.no) : at.next) as string);
    }
    if (at?.kind !== 'end' || decisions === 0) c.fail(`${path}.nodes`);
  });
}

const MIN_PIXELS = 3;
const MAX_PIXELS = 8;

function checkPixels(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'arts', (a, path) => {
    c.text(a, 'name', path);
    const rows = a.rows;
    const width = Array.isArray(rows) && typeof rows[0] === 'string' ? rows[0].length : 0;
    const ok =
      Array.isArray(rows) &&
      rows.length >= MIN_PIXELS &&
      rows.length <= MAX_PIXELS &&
      width >= MIN_PIXELS &&
      width <= MAX_PIXELS &&
      rows.every((r) => typeof r === 'string' && /^[01]+$/.test(r) && r.length === width) &&
      rows.some((r) => (r as string).includes('1'));
    if (!ok) c.fail(`${path}.rows`);
    c.str(a, 'hint', path);
    c.str(a, 'explanation', path);
  });
}

const MAX_FOLDERS = 12;
const isFolderPath = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/.test(v);

function checkTerminal(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'tasks', (t, path) => {
    c.text(t, 'ask', path);
    const folders = t.folders;
    // Cada pasta dentro de outra precisa que a de fora exista.
    const okFolders =
      Array.isArray(folders) &&
      folders.length >= 1 &&
      folders.length <= MAX_FOLDERS &&
      folders.every(isFolderPath) &&
      new Set(folders).size === folders.length &&
      folders.every((f: string) => !f.includes('/') || folders.includes(f.slice(0, f.lastIndexOf('/'))));
    if (!okFolders) c.fail(`${path}.folders`);
    const files = c.list(t, 'files', path, 1);
    const names: string[] = [];
    files?.forEach((f, i) => {
      const at = `${path}.files.${i}`;
      if (!(f.folder === '' || (okFolders && (folders as string[]).includes(f.folder as string)))) c.fail(`${at}.folder`);
      if (!isText(f.name) || /\s|\//.test(f.name) || names.includes(f.name)) c.fail(`${at}.name`);
      else names.push(f.name);
    });
    if (!names.includes(t.target as string)) c.fail(`${path}.target`);
    c.str(t, 'hint', path);
    c.str(t, 'explanation', path);
  });
}

const VALUE_TYPES = ['int', 'float', 'str', 'bool', 'list'];

function checkTypes(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'rounds', (r, path) => {
    const values = c.list(r, 'values', path, 1);
    const texts: string[] = [];
    values?.forEach((v, i) => {
      const at = `${path}.values.${i}`;
      // O valor aparece na tela e é a chave do item: sem repetir.
      if (!isText(v.text) || texts.includes(v.text)) c.fail(`${at}.text`);
      else texts.push(v.text);
      c.oneOf(v, 'type', at, VALUE_TYPES);
    });
    c.str(r, 'hint', path);
    c.str(r, 'explanation', path);
  });
}

const MAX_BST_DEPTH = 4;

/** Altura da árvore de busca montada inserindo os valores nessa ordem. */
function bstDepth(values: readonly number[]): number {
  const nodes: { v: number; l: number; r: number }[] = [];
  let deepest = 0;
  for (const v of values) {
    let depth = 1;
    if (nodes.length) {
      let at = 0;
      for (let node = nodes[at]; node; node = nodes[at]) {
        depth += 1;
        const side = v < node.v ? 'l' : 'r';
        if (node[side] < 0) {
          node[side] = nodes.length;
          break;
        }
        at = node[side];
      }
    }
    nodes.push({ v, l: -1, r: -1 });
    deepest = Math.max(deepest, depth);
  }
  return deepest;
}

function checkBst(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'rounds', (r, path) => {
    const nums = (value: unknown, min: number, max: number) =>
      Array.isArray(value) && value.length >= min && value.length <= max && value.every((v) => isIntIn(v, 1, 999));
    const okTree = nums(r.tree, 1, 7);
    const okInsert = nums(r.insert, 1, 3);
    if (!okTree) c.fail(`${path}.tree`);
    if (!okInsert) c.fail(`${path}.insert`);
    if (okTree && okInsert) {
      const all = [...(r.tree as number[]), ...(r.insert as number[])];
      if (new Set(all).size !== all.length || bstDepth(all) > MAX_BST_DEPTH) c.fail(`${path}.insert`);
    }
    c.str(r, 'hint', path);
    c.str(r, 'explanation', path);
  });
}

/** Menor número de eventos de `start` até `goal` (`null`: não chega). */
function statesShortest(transitions: readonly Obj[], start: unknown, goal: unknown): number | null {
  const seen = new Map<unknown, number>([[start, 0]]);
  const queue = [start];
  while (queue.length) {
    const at = queue.shift();
    if (at === goal) return seen.get(at) ?? 0;
    for (const t of transitions) {
      if (t.from !== at || seen.has(t.to)) continue;
      seen.set(t.to, (seen.get(at) ?? 0) + 1);
      queue.push(t.to);
    }
  }
  return null;
}

function checkStates(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'machines', (m, path) => {
    c.text(m, 'ask', path);
    const states = c.list(m, 'states', path, 2);
    states?.forEach((s, i) => c.text(s, 'label', `${path}.states.${i}`));
    const ids = states ? c.ids(states, `${path}.states`) : null;
    const transitions = c.list(m, 'transitions', path, 1);
    const seen: string[] = [];
    transitions?.forEach((t, i) => {
      const at = `${path}.transitions.${i}`;
      if (!ids?.includes(t.from as string)) c.fail(`${at}.from`);
      if (!ids?.includes(t.to as string)) c.fail(`${at}.to`);
      // Um evento leva a um lugar só a partir de cada estado.
      if (!isText(t.event) || seen.includes(`${t.from}|${t.event}`)) c.fail(`${at}.event`);
      else seen.push(`${t.from}|${t.event}`);
    });
    if (!ids?.includes(m.start as string)) c.fail(`${path}.start`);
    if (!ids?.includes(m.goal as string) || m.goal === m.start) c.fail(`${path}.goal`);
    else if (transitions && statesShortest(transitions, m.start, m.goal) === null) c.fail(`${path}.goal`);
    c.str(m, 'hint', path);
    c.str(m, 'explanation', path);
  });
}

// ── Especial de Natal ──────────────────────────────────────────────────────────────────

const isPos = (p: unknown, cols: number, rows: number): p is { x: number; y: number } =>
  isObj(p) && isIntIn(p.x, 0, cols - 1) && isIntIn(p.y, 0, rows - 1);

function checkTreno(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'maps', (m, path) => {
    const okSize = isIntIn(m.cols, 2, SLEIGH_GRID) && isIntIn(m.rows, 1, SLEIGH_GRID);
    if (!okSize) c.fail(`${path}.cols`);
    const cols = okSize ? (m.cols as number) : 0;
    const rows = okSize ? (m.rows as number) : 0;
    const start = m.start;
    const okStart = isPos(start, cols, rows) && SLEIGH_DIRS.includes((start as Obj).dir as Dir);
    if (!okStart) c.fail(`${path}.start`);
    const cells = (key: string, min: number) => {
      const list = m[key];
      if (!Array.isArray(list) || list.length < min || !list.every((p) => isPos(p, cols, rows))) {
        c.fail(`${path}.${key}`);
        return null;
      }
      return list as { x: number; y: number }[];
    };
    const chimneys = cells('chimneys', 1);
    const trees = cells('trees', 0);
    if (chimneys && trees) {
      const all = [...chimneys, ...trees].map((p) => `${p.x},${p.y}`);
      if (new Set(all).size !== all.length) c.fail(`${path}.trees`);
      if (okStart && trees.some((p) => p.x === (start as Obj).x && p.y === (start as Obj).y)) c.fail(`${path}.trees`);
    }
    if (!isIntIn(m.maxBlocks, 1, 8)) c.fail(`${path}.maxBlocks`);
    const sol = m.solution;
    const blocks = isObj(sol) && Array.isArray(sol.blocks) ? sol.blocks : null;
    const okSol =
      isObj(sol) &&
      isIntIn(sol.repeat, 1, MAX_REPEAT) &&
      blocks !== null &&
      blocks.length >= 1 &&
      blocks.every((b) => isObj(b) && SLEIGH_CMDS.includes(b.cmd as SleighCmd) && isIntIn(b.times, 1, MAX_TIMES));
    if (!okSol) c.fail(`${path}.solution`);
    else if (okSize && okStart && chimneys && trees && isIntIn(m.maxBlocks, 1, 8)) {
      const program = sol as unknown as SleighProgram;
      const flown = fly({ cols, rows, start: start as unknown as Pose, chimneys, trees }, program);
      if (program.blocks.length > (m.maxBlocks as number) || flown.outcome !== 'ok') c.fail(`${path}.solution`);
    }
    c.str(m, 'hint', path);
    c.str(m, 'explanation', path);
  });
}

function checkFabrica(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'machines', (m, path) => {
    c.text(m, 'ask', path);
    const examples = c.list(m, 'examples', path, 2);
    const okExamples =
      examples !== null &&
      examples.length <= 4 &&
      examples.every((e) => isIntIn(e.input, 0, 99) && isIntIn(e.output, -999, 999)) &&
      new Set(examples.map((e) => e.input)).size === examples.length;
    if (examples && !okExamples) c.fail(`${path}.examples`);
    const palette = m.palette;
    const okPalette =
      Array.isArray(palette) && palette.length >= 2 && palette.length <= 6 && palette.every(isOp) && new Set(palette).size === palette.length;
    if (!okPalette) c.fail(`${path}.palette`);
    if (!isIntIn(m.slots, 1, MAX_SLOTS)) c.fail(`${path}.slots`);
    else if (okExamples && okPalette && !findOps(palette as string[], m.slots as number, examples as unknown as MachineExample[])) {
      c.fail(`${path}.examples`);
    }
    c.str(m, 'hint', path);
    c.str(m, 'explanation', path);
  });
}

const isBlinkRule = (r: unknown): r is BlinkRule => isObj(r) && validRule(r as unknown as BlinkRule);

function checkPisca(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'puzzles', (p, path) => {
    const okSteps = isIntIn(p.steps, MIN_BLINK_STEPS, MAX_BLINK_STEPS);
    if (!okSteps) c.fail(`${path}.steps`);
    const steps = okSteps ? (p.steps as number) : MAX_BLINK_STEPS;
    const choices = p.choices;
    const okChoices =
      Array.isArray(choices) &&
      choices.length >= 2 &&
      choices.length <= 6 &&
      choices.every(isBlinkRule) &&
      choices.every((a, i) => choices.every((b, j) => i === j || !samePattern(a, b, steps)));
    if (!okChoices) c.fail(`${path}.choices`);
    const bulbs = c.list(p, 'bulbs', path, 1);
    if (bulbs && bulbs.length > 5) c.fail(`${path}.bulbs`);
    bulbs?.forEach((b, i) => {
      const at = `${path}.bulbs.${i}`;
      c.oneOf(b, 'color', at, BULB_COLORS);
      if (!isBlinkRule(b.rule)) c.fail(`${at}.rule`);
      else if (okChoices && !(choices as BlinkRule[]).some((r) => samePattern(r, b.rule as BlinkRule, steps))) c.fail(`${at}.rule`);
    });
    if (bulbs) c.ids(bulbs, `${path}.bulbs`);
    c.str(p, 'hint', path);
    c.str(p, 'explanation', path);
  });
}

function checkListaTable(c: Check, table: unknown): ListTable | null {
  if (!isObj(table)) {
    c.fail('data.table');
    return null;
  }
  const ok = c.text(table, 'name', 'data.table');
  const columns = c.list(table, 'columns', 'data.table', 2);
  columns?.forEach((col, i) => {
    c.text(col, 'label', `data.table.columns.${i}`);
    c.oneOf(col, 'kind', `data.table.columns.${i}`, ['text', 'number']);
  });
  const colIds = columns ? c.ids(columns, 'data.table.columns') : null;
  if (columns && columns.length > 5) c.fail('data.table.columns');
  const rows = c.list(table, 'rows', 'data.table', 2);
  if (rows && rows.length > 10) c.fail('data.table.rows');
  let okRows = rows !== null;
  rows?.forEach((r, i) => {
    const cells = r.cells;
    const good =
      isObj(cells) &&
      !!colIds &&
      Object.keys(cells).length === colIds.length &&
      columns!.every((col) => {
        const v = cells[col.id as string];
        return col.kind === 'number' ? isInt(v) : isText(v);
      });
    if (!good) {
      okRows = false;
      c.fail(`data.table.rows.${i}.cells`);
    }
  });
  const rowIds = rows ? c.ids(rows, 'data.table.rows') : null;
  return ok && colIds && okRows && rowIds && columns!.length <= 5 && rows!.length <= 10 ? (table as unknown as ListTable) : null;
}

function checkLista(c: Check, data: Obj) {
  checkAbout(c, data);
  const table = checkListaTable(c, data.table);
  checkItems(c, data, 'queries', (q, path) => {
    c.text(q, 'ask', path);
    const okMax = isIntIn(q.maxConds, 1, 2);
    if (!okMax) c.fail(`${path}.maxConds`);
    const target = q.target;
    const ids = table?.rows.map((r) => r.id) ?? [];
    const okTarget =
      Array.isArray(target) &&
      target.length >= 1 &&
      new Set(target).size === target.length &&
      (!table || (target.every((t) => ids.includes(t as string)) && target.length < ids.length));
    if (!okTarget) c.fail(`${path}.target`);
    else if (table && okMax && !findFilter(table, target as string[], q.maxConds as number)) c.fail(`${path}.target`);
    c.str(q, 'hint', path);
    c.str(q, 'explanation', path);
  });
}

function checkRota(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'maps', (m, path) => {
    const nodes = c.list(m, 'nodes', path, MIN_ROUTE_NODES);
    if (nodes && nodes.length > MAX_ROUTE_NODES) c.fail(`${path}.nodes`);
    nodes?.forEach((n, i) => {
      const at = `${path}.nodes.${i}`;
      c.text(n, 'label', at);
      if (!isIntIn(n.x, 0, 100)) c.fail(`${at}.x`);
      if (!isIntIn(n.y, 0, 100)) c.fail(`${at}.y`);
    });
    const ids = nodes ? c.ids(nodes, `${path}.nodes`) : null;
    const edges = c.list(m, 'edges', path, 2);
    const pairs: string[] = [];
    edges?.forEach((e, i) => {
      const at = `${path}.edges.${i}`;
      const pair = [e.a, e.b].sort().join('|');
      if (!ids?.includes(e.a as string) || !ids.includes(e.b as string) || e.a === e.b || pairs.includes(pair)) c.fail(`${at}.b`);
      else pairs.push(pair);
      if (!isIntIn(e.km, 1, 99)) c.fail(`${at}.km`);
    });
    if (nodes && ids && edges && nodes.length <= MAX_ROUTE_NODES && !bestTour(m as unknown as RouteMap)) c.fail(`${path}.edges`);
    c.str(m, 'hint', path);
    c.str(m, 'explanation', path);
  });
}

function checkMeias(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'programs', (p, path) => {
    if (!c.strings(p, 'lines', path, 1)) return;
    const lines = p.lines as string[];
    const run = execute(lines);
    const end = run.snapshots.at(-1) ?? {};
    const ok =
      lines.length <= 8 &&
      run.error === null &&
      run.names.length >= MIN_VARS &&
      run.names.length <= MAX_VARS &&
      run.snapshots.every((s) => Object.values(s).every((v) => v >= -99 && v <= 99)) &&
      Object.values(end).every((v) => v >= 0 && v <= MAX_CANDIES);
    if (!ok) c.fail(`${path}.lines`);
    c.str(p, 'hint', path);
    c.str(p, 'explanation', path);
  });
}

const BELT_FIELDS: Record<string, { ops: readonly string[]; ok: (v: unknown) => boolean }> = {
  cor: { ops: ['==', '!='], ok: (v) => GIFT_COLORS.includes(v as GiftColor) },
  tamanho: { ops: ['==', '!='], ok: (v) => GIFT_SIZES.includes(v as GiftSize) },
  peso: { ops: ['==', '!=', '>', '<', '>=', '<='], ok: (v) => isIntIn(v, 1, MAX_BELT_WEIGHT) },
  fragil: { ops: ['==', '!='], ok: (v) => typeof v === 'boolean' },
};

function beltCondOk(cond: unknown, depth = 0): boolean {
  if (!isObj(cond)) return false;
  if ('all' in cond || 'any' in cond) {
    const parts = (cond.all ?? cond.any) as unknown;
    return depth === 0 && Array.isArray(parts) && parts.length >= 2 && parts.length <= 3 && parts.every((p) => beltCondOk(p, depth + 1));
  }
  const field = BELT_FIELDS[cond.field as string];
  return !!field && field.ops.includes(cond.op as string) && field.ok(cond.value);
}

function checkEsteira(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'belts', (b, path) => {
    const chutes = c.list(b, 'chutes', path, 2);
    if (chutes && chutes.length > 4) c.fail(`${path}.chutes`);
    chutes?.forEach((ch, i) => c.text(ch, 'label', `${path}.chutes.${i}`));
    const chuteIds = chutes ? c.ids(chutes, `${path}.chutes`) : null;
    const rules = c.list(b, 'rules', path, 2);
    if (rules && rules.length > 4) c.fail(`${path}.rules`);
    rules?.forEach((r, i) => {
      const at = `${path}.rules.${i}`;
      const last = i === rules.length - 1;
      if (last ? r.when !== null : !beltCondOk(r.when)) c.fail(`${at}.when`);
      if (!chuteIds?.includes(r.to as string)) c.fail(`${at}.to`);
    });
    const gifts = c.list(b, 'gifts', path, 2);
    if (gifts && gifts.length > 6) c.fail(`${path}.gifts`);
    gifts?.forEach((g, i) => {
      const at = `${path}.gifts.${i}`;
      c.oneOf(g, 'color', at, GIFT_COLORS);
      c.oneOf(g, 'size', at, GIFT_SIZES);
      if (!isIntIn(g.weight, 1, MAX_BELT_WEIGHT)) c.fail(`${at}.weight`);
      if (typeof g.fragile !== 'boolean') c.fail(`${at}.fragile`);
    });
    if (gifts) c.ids(gifts, `${path}.gifts`);
    c.str(b, 'hint', path);
    c.str(b, 'explanation', path);
  });
}

function checkPrateleira(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'programs', (p, path) => {
    const okBox =
      Array.isArray(p.box) && p.box.length >= 2 && p.box.length <= 8 && p.box.every(isToy) && new Set(p.box).size === p.box.length;
    if (!okBox) c.fail(`${path}.box`);
    if (c.strings(p, 'lines', path, 1)) {
      const lines = p.lines as string[];
      const run = runList(lines);
      const all = run.states.flat();
      const end = run.states.at(-1) ?? [];
      const ok =
        lines.length <= 6 && run.error === null && all.every(isToy) && end.length >= 1 && run.states.every((s) => s.length <= MAX_SHELF);
      if (!ok) c.fail(`${path}.lines`);
      else if (okBox && !end.every((t) => (p.box as string[]).includes(t))) c.fail(`${path}.box`);
    }
    c.str(p, 'hint', path);
    c.str(p, 'explanation', path);
  });
}

function claimOk(claim: unknown, ids: readonly string[], depth = 0): boolean {
  if (!isObj(claim) || depth > 2) return false;
  if ('is' in claim) return ids.includes(claim.is as string);
  if ('not' in claim) return ids.includes(claim.not as string);
  const parts = (claim.and ?? claim.or) as unknown;
  return Array.isArray(parts) && parts.length === 2 && parts.every((p) => claimOk(p, ids, depth + 1));
}

function checkBiscoitos(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'mysteries', (m, path) => {
    const suspects = c.list(m, 'suspects', path, 3);
    if (suspects && suspects.length > 4) c.fail(`${path}.suspects`);
    suspects?.forEach((s, i) => {
      c.text(s, 'name', `${path}.suspects.${i}`);
      c.oneOf(s, 'kind', `${path}.suspects.${i}`, SUSPECT_KINDS);
    });
    const ids = suspects ? c.ids(suspects, `${path}.suspects`) : null;
    const statements = c.list(m, 'statements', path, 2);
    let okStatements = statements !== null && statements.length <= 4;
    if (statements && statements.length > 4) c.fail(`${path}.statements`);
    statements?.forEach((s, i) => {
      const at = `${path}.statements.${i}`;
      if (!ids?.includes(s.by as string)) {
        okStatements = false;
        c.fail(`${at}.by`);
      }
      if (!claimOk(s.claim, ids ?? [])) {
        okStatements = false;
        c.fail(`${at}.claim`);
      }
    });
    if (statements && new Set(statements.map((s) => s.by)).size !== statements.length) c.fail(`${path}.statements`);
    if (!isIntIn(m.liars, 0, statements?.length ?? 0)) c.fail(`${path}.liars`);
    else if (ids && okStatements && culprits(m as unknown as Mystery).length !== 1) c.fail(`${path}.liars`);
    c.str(m, 'hint', path);
    c.str(m, 'explanation', path);
  });
}

function checkGolpe(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'cases', (k, path) => {
    c.oneOf(k, 'channel', path, LINK_CHANNELS);
    c.text(k, 'from', path);
    c.text(k, 'message', path);
    if (typeof k.url !== 'string' || k.url.length > 120 || !parseLink(k.url)) c.fail(`${path}.url`);
    if (typeof k.official !== 'string' || !validOfficial(k.official)) c.fail(`${path}.official`);
    c.str(k, 'hint', path);
    c.str(k, 'explanation', path);
  });
}

function checkSueter(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'sweaters', (s, path) => {
    c.text(s, 'name', path);
    const palette = s.palette;
    const okPalette =
      Array.isArray(palette) && palette.length >= 2 && palette.length <= 5 && palette.every(isYarn) && new Set(palette).size === palette.length;
    if (!okPalette) c.fail(`${path}.palette`);
    if (c.strings(s, 'rows', path, SWEATER_MIN)) {
      const decoded = (s.rows as string[]).map(decodeRow);
      const width = decoded[0]?.length ?? 0;
      const ok =
        decoded.length <= SWEATER_MAX &&
        width >= SWEATER_MIN &&
        width <= SWEATER_MAX &&
        decoded.every((r) => r !== null && r.length === width && (!okPalette || r.every((y) => (palette as string[]).includes(y))));
      if (!ok) c.fail(`${path}.rows`);
    }
    c.str(s, 'hint', path);
    c.str(s, 'explanation', path);
  });
}

function checkSaco(c: Check, data: Obj) {
  checkAbout(c, data);
  checkItems(c, data, 'sacks', (s, path) => {
    const gifts = c.list(s, 'gifts', path, MIN_SACK_GIFTS);
    if (gifts && gifts.length > MAX_SACK_GIFTS) c.fail(`${path}.gifts`);
    let okGifts = gifts !== null && gifts.length <= MAX_SACK_GIFTS;
    gifts?.forEach((g, i) => {
      const at = `${path}.gifts.${i}`;
      c.text(g, 'name', at);
      c.oneOf(g, 'icon', at, GIFT_ICONS);
      if (!isIntIn(g.weight, 1, MAX_GIFT_WEIGHT)) okGifts = c.fail(`${at}.weight`);
      if (!isIntIn(g.joy, 1, MAX_JOY)) okGifts = c.fail(`${at}.joy`);
    });
    if (gifts) c.ids(gifts, `${path}.gifts`);
    if (!isIntIn(s.capacity, 1, MAX_CAPACITY)) c.fail(`${path}.capacity`);
    else if (okGifts && gifts) {
      const weights = gifts.map((g) => g.weight as number);
      const cap = s.capacity as number;
      // Pelo menos um cabe, e nem todos cabem juntos (senão não há escolha a fazer).
      if (Math.min(...weights) > cap || weights.reduce((a, b) => a + b, 0) <= cap) c.fail(`${path}.capacity`);
    }
    c.str(s, 'hint', path);
    c.str(s, 'explanation', path);
  });
}

/** Lista de valores conhecidos, sem repetir, com pelo menos um. */
function subset(c: Check, o: Obj, key: string, path: string, allowed: readonly string[]): string[] | null {
  const v = o[key];
  const ok = Array.isArray(v) && v.length >= 1 && v.every((x) => allowed.includes(x as string)) && new Set(v).size === v.length;
  if (!ok) c.fail(`${path}.${key}`);
  return ok ? (v as string[]) : null;
}

/** Falas de uma cena (podem faltar: a cena é pulada). */
function checkLines(c: Check, o: Obj, key: string, path: string) {
  const lines = c.list(o, key, path);
  if (!lines) return;
  if (lines.length > MAX_LINES) c.fail(`${path}.${key}`);
  lines.forEach((l, i) => {
    c.oneOf(l, 'who', `${path}.${key}.${i}`, SPEAKERS);
    c.text(l, 'text', `${path}.${key}.${i}`);
  });
}

function checkBatalha(c: Check, data: Obj) {
  checkAbout(c, data);
  if (!isIntIn(data.energy, MIN_ENERGY, MAX_ENERGY)) c.fail('data.energy');
  const skills = subset(c, data, 'skills', 'data', SKILLS);
  if (skills && !skills.includes('raio')) c.fail('data.skills');
  checkItems(c, data, 'battles', (b, path) => {
    c.oneOf(b, 'place', path, PLACES);
    const enemies = b.enemies;
    const ok =
      Array.isArray(enemies) &&
      enemies.length >= 1 &&
      enemies.length <= MAX_START_ENEMIES &&
      enemies.every((e) => ENEMY_KINDS.includes(e as never)) &&
      enemies.filter((e) => e === 'glitch').length <= 1;
    if (!ok) c.fail(`${path}.enemies`);
    else if (skills) {
      // Cada inimigo precisa da habilidade que o vence (senão a luta não tem saída).
      const needs: Record<string, string> = { impostor: 'checar', troia: 'escanear', glitch: 'backup' };
      if ((enemies as string[]).some((e) => needs[e] && !skills.includes(needs[e]))) c.fail(`${path}.enemies`);
    }
    checkLines(c, b, 'intro', path);
    checkLines(c, b, 'outro', path);
    c.str(b, 'hint', path);
    c.str(b, 'explanation', path);
  });
}

const isCellList = (v: unknown): v is DefenseCell[] =>
  Array.isArray(v) && v.every((x) => Array.isArray(x) && x.length === 2 && x.every((n) => isInt(n)));

function checkDefesa(c: Check, data: Obj) {
  checkAbout(c, data);
  const map = data.map;
  if (!isObj(map) || !isCellList(map.path) || !isCellList(map.slots)) c.fail('data.map');
  else {
    const problem = mapProblem({ path: map.path, slots: map.slots });
    if (problem) c.fail(`data.map.${problem}`);
  }
  if (!isIntIn(data.cookies, TOWER_COST, MAX_COOKIES)) c.fail('data.cookies');
  if (!isIntIn(data.lives, 1, MAX_LIVES)) c.fail('data.lives');
  const ammo = subset(c, data, 'ammo', 'data', AMMO);
  subset(c, data, 'conds', 'data', CONDS);
  subset(c, data, 'priorities', 'data', PRIORITIES);
  const waves = data.waves;
  const okWaves =
    Array.isArray(waves) &&
    waves.length >= 1 &&
    waves.length <= MAX_WAVES &&
    waves.every((w) => Array.isArray(w) && w.length >= 1 && w.length <= MAX_WAVE_FOES && w.every((f) => FOES.includes(f as never)));
  if (!okWaves) c.fail('data.waves');
  else {
    const all = (waves as FoeKind[][]).flat();
    const bosses = (waves as FoeKind[][]).map((w) => w.filter((f) => f === 'colosso').length);
    // O chefe só na última onda, uma vez; e blindados pedem uma munição que os fira.
    if (bosses.slice(0, -1).some((x) => x > 0) || (bosses.at(-1) ?? 0) > 1) c.fail('data.waves');
    else if (ammo && all.some((f) => FOE_INFO[f].armored) && !ammo.includes('chocolate')) c.fail('data.ammo');
  }
  checkLines(c, data, 'intro', 'data');
  checkLines(c, data, 'outro', 'data');
  c.str(data, 'hint', 'data');
  c.str(data, 'explanation', 'data');
}

const GAME_CHECKS: Record<PlayableGame, (c: Check, data: Obj) => void> = {
  algorithm: checkAlgorithm,
  'bug-hunt': checkBugHunt,
  'complete-code': checkCompleteCode,
  memory: checkMemory,
  lightning: checkLightning,
  database: checkDatabase,
  binary: checkBinary,
  trace: checkTrace,
  gates: checkGates,
  guess: checkGuess,
  sort: checkSort,
  pattern: checkPattern,
  robot: checkRobot,
  hanoi: checkHanoi,
  graph: checkGraph,
  cipher: checkCipher,
  rgb: checkRgb,
  detective: checkDetective,
  network: checkNetwork,
  'ui-builder': checkUiBuilder,
  'ai-review': checkAiReview,
  password: checkPassword,
  phishing: checkPhishing,
  stack: checkStack,
  flow: checkFlow,
  pixels: checkPixels,
  terminal: checkTerminal,
  types: checkTypes,
  bst: checkBst,
  states: checkStates,
  'natal-treno': checkTreno,
  'natal-fabrica': checkFabrica,
  'natal-pisca': checkPisca,
  'natal-lista': checkLista,
  'natal-rota': checkRota,
  'natal-meias': checkMeias,
  'natal-esteira': checkEsteira,
  'natal-prateleira': checkPrateleira,
  'natal-biscoitos': checkBiscoitos,
  'natal-golpe': checkGolpe,
  'natal-sueter': checkSueter,
  'natal-saco': checkSaco,
  'natal-batalha': checkBatalha,
  'natal-defesa': checkDefesa,
};

/** `jogo:fase` → as duas partes (ou null se o jogo não tem fases jogáveis). */
export function splitLevelRef(ref: string): { game: PlayableGame; level: string } | null {
  const at = ref.indexOf(':');
  const game = ref.slice(0, at) as PlayableGame;
  const level = ref.slice(at + 1);
  return at > 0 && level !== '' && PLAYABLE_GAMES.includes(game) ? { game, level } : null;
}

function checkGameLevel(c: Check, ref: string, data: Obj) {
  const parts = splitLevelRef(ref);
  if (!parts) c.fail('ref');
  else checkId(c, data, parts.level);
  c.text(data, 'title', 'data');
  if (!(isInt(data.xp) && data.xp >= 1 && data.xp <= MAX_LEVEL_XP)) c.fail('data.xp');
  if (parts) GAME_CHECKS[parts.game](c, data);
}

function checkTerm(c: Check, data: Obj) {
  c.text(data, 'name', 'data');
  c.oneOf(data, 'category', 'data', TERM_CATEGORIES);
  c.text(data, 'simple', 'data');
  c.str(data, 'technical', 'data');
  c.str(data, 'example', 'data');
  c.strings(data, 'professions', 'data');
  c.strings(data, 'related', 'data');
  c.optStr(data, 'pronunciation', 'data');
  const translations = data.translations;
  if (!isObj(translations)) return void c.fail('data.translations');
  c.str(translations, 'en', 'data.translations');
  c.str(translations, 'es', 'data.translations');
  c.str(translations, 'fr', 'data.translations');
  if (!isObj(translations.zh)) return void c.fail('data.translations.zh');
  c.str(translations.zh, 'hanzi', 'data.translations.zh');
  c.str(translations.zh, 'pinyin', 'data.translations.zh');
}

function checkProfession(c: Check, data: Obj) {
  c.text(data, 'name', 'data');
  c.oneOf(data, 'area', 'data', AREAS);
  c.str(data, 'oneLiner', 'data');
  if (data.detail === undefined) return;
  const detail = data.detail;
  if (!isObj(detail)) return void c.fail('data.detail');
  c.str(detail, 'description', 'data.detail');
  for (const key of ['responsibilities', 'tools', 'technologies', 'skills', 'prerequisites', 'projects', 'competences']) {
    c.strings(detail, key, 'data.detail');
  }
  const modules = c.list(detail, 'modules', 'data.detail');
  modules?.forEach((module, i) => {
    c.oneOf(module, 'level', `data.detail.modules.${i}`, LEVELS);
    c.text(module, 'title', `data.detail.modules.${i}`);
    c.oneOf(module, 'kind', `data.detail.modules.${i}`, MODULE_KINDS);
  });
}

function checkQuickChallenge(c: Check, data: Obj) {
  c.text(data, 'question', 'data');
  checkOptions(c, data, 'data');
  c.str(data, 'explanation', 'data');
  c.text(data, 'conceptId', 'data');
}

/**
 * Problemas no formato de um item, pelo caminho do campo ("data.steps.2.options", "ref").
 * Lista vazia = o app consegue mostrar.
 */
export function contentProblems(kind: string, ref: string, data: unknown): string[] {
  const c = new Check();
  if (!isObj(data)) return ['data'];
  switch (kind) {
    case 'lesson':
    case 'assessment':
      checkId(c, data, ref);
      checkLesson(c, kind, data);
      break;
    case 'game_level':
      checkGameLevel(c, ref, data);
      break;
    case 'term':
      checkId(c, data, ref);
      checkTerm(c, data);
      break;
    case 'profession':
      checkId(c, data, ref);
      checkProfession(c, data);
      break;
    case 'quick_challenge':
      checkId(c, data, ref);
      checkQuickChallenge(c, data);
      break;
    default:
      return ['kind'];
  }
  return c.errors;
}
