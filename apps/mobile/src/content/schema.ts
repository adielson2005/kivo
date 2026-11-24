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
export const PLAYABLE_GAMES = ['algorithm', 'bug-hunt', 'complete-code', 'memory', 'lightning', 'database', 'binary', 'trace'] as const;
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
const NEXT_PATHS = ['/game/algorithm', '/game/bug-hunt', '/game/complete-code', '/game/memory', '/game/lightning', '/game/database', '/game/binary', '/game/trace', '/dictionary'];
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

const GAME_CHECKS: Record<PlayableGame, (c: Check, data: Obj) => void> = {
  algorithm: checkAlgorithm,
  'bug-hunt': checkBugHunt,
  'complete-code': checkCompleteCode,
  memory: checkMemory,
  lightning: checkLightning,
  database: checkDatabase,
  binary: checkBinary,
  trace: checkTrace,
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
