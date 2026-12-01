/**
 * Conteúdo vivo: o que veio com o app, com o que foi publicado no painel por cima.
 *
 * - O conteúdo instalado (`bundled`) é a base: o app funciona sem internet e sem servidor.
 * - Quando o catálogo do servidor chega (services/catalog), cada item publicado passa pelas
 *   regras de formato (schema.ts) e então substitui o item de mesmo id — ou entra como novo.
 *   Item fora do formato é ignorado: vale o que veio com o app.
 * - O que o servidor diz que saiu do ar (arquivado) some daqui. O que o servidor nem conhece
 *   continua como veio com o app.
 *
 * As telas leem com `useContent()` (atualiza quando o catálogo muda); o resto do código, com
 * `content()` e os atalhos `lessonById`, `termById` e `professionById`.
 */
import { useSyncExternalStore } from 'react';

import type { AlgorithmLevel } from '@/domain/games/algorithm';
import type { BinaryLevel } from '@/domain/games/binary';
import type { BugLevel } from '@/domain/games/bugHunt';
import type { CompleteLevel } from '@/domain/games/completeCode';
import type { DbLevel } from '@/domain/games/database';
import type { LightningRound } from '@/domain/games/lightning';
import type { MemoryLevel } from '@/domain/games/memory';
import type { TraceLevel } from '@/domain/games/trace';
import type { GatesLevel } from '@/domain/games/gates';
import type { GuessLevel } from '@/domain/games/guess';
import type { SortLevel } from '@/domain/games/sort';
import type { PatternLevel } from '@/domain/games/pattern';
import type { RobotLevel } from '@/domain/games/robot';
import type { HanoiLevel } from '@/domain/games/hanoi';
import type { GraphLevel } from '@/domain/games/graph';
import type { CipherLevel } from '@/domain/games/cipher';
import type { RgbLevel } from '@/domain/games/rgb';
import type { DetectiveLevel } from '@/domain/games/detective';
import type { NetworkLevel } from '@/domain/games/network';
import type { UiLevel } from '@/domain/games/uiBuilder';
import type { AiReviewLevel } from '@/domain/games/aiReview';
import type { PasswordLevel } from '@/domain/games/password';
import type { PhishingLevel } from '@/domain/games/phishing';
import type { StackLevel } from '@/domain/games/stack';
import type { FlowLevel } from '@/domain/games/flow';
import type { PixelLevel } from '@/domain/games/pixels';
import type { TerminalLevel } from '@/domain/games/terminal';
import type { TypesLevel } from '@/domain/games/types';
import type { BstLevel } from '@/domain/games/bst';
import type { StatesLevel } from '@/domain/games/states';
import type { SleighLevel } from '@/domain/games/natal/treno';
import type { FactoryLevel } from '@/domain/games/natal/fabrica';
import type { BlinkLevel } from '@/domain/games/natal/pisca';
import type { ListLevel } from '@/domain/games/natal/lista';
import type { RouteLevel } from '@/domain/games/natal/rota';
import type { StockingLevel } from '@/domain/games/natal/meias';
import type { BeltLevel } from '@/domain/games/natal/esteira';
import type { ShelfLevel } from '@/domain/games/natal/prateleira';
import type { MysteryLevel } from '@/domain/games/natal/biscoitos';
import type { LinkLevel } from '@/domain/games/natal/golpe';
import type { SweaterLevel } from '@/domain/games/natal/sueter';
import type { SackLevel } from '@/domain/games/natal/saco';
import type { BattleLevel } from '@/domain/games/natal/batalha';
import type { DefenseLevel } from '@/domain/games/natal/defesa';

import { algorithmLevels } from './algorithmLevels';
import { binaryLevels } from './binaryLevels';
import { bugHuntLevels } from './bugHuntLevels';
import { buildCatalog } from './catalog';
import { completeCodeLevels } from './completeCodeLevels';
import { databaseLevels } from './databaseLevels';
import { type Term, terms } from './dictionary';
import { type Lesson, lessons } from './lessons';
import { lightningRounds } from './lightningRounds';
import { memoryLevels } from './memoryLevels';
import { type Profession, professions } from './professions';
import { type QuickChallenge, quickChallenges } from './quickChallenges';
import { traceLevels } from './traceLevels';
import { gatesLevels } from './gatesLevels';
import { guessLevels } from './guessLevels';
import { sortLevels } from './sortLevels';
import { patternLevels } from './patternLevels';
import { robotLevels } from './robotLevels';
import { hanoiLevels } from './hanoiLevels';
import { graphLevels } from './graphLevels';
import { cipherLevels } from './cipherLevels';
import { rgbLevels } from './rgbLevels';
import { detectiveLevels } from './detectiveLevels';
import { networkLevels } from './networkLevels';
import { uiBuilderLevels } from './uiBuilderLevels';
import { aiReviewLevels } from './aiReviewLevels';
import { passwordLevels } from './passwordLevels';
import { phishingLevels } from './phishingLevels';
import { stackLevels } from './stackLevels';
import { flowLevels } from './flowLevels';
import { pixelLevels } from './pixelLevels';
import { terminalLevels } from './terminalLevels';
import { typesLevels } from './typesLevels';
import { bstLevels } from './bstLevels';
import { statesLevels } from './statesLevels';
import {
  biscoitosLevels,
  esteiraLevels,
  fabricaLevels,
  golpeLevels,
  listaLevels,
  meiasLevels,
  piscaLevels,
  prateleiraLevels,
  rotaLevels,
  sacoLevels,
  batalhaLevels,
  defesaLevels,
  sueterLevels,
  trenoLevels,
} from './natal';
import {
  CONTENT_KINDS,
  type ContentKind,
  contentProblems,
  PLAYABLE_GAMES,
  type PlayableGame,
  splitLevelRef,
} from './schema';

export type Levels = {
  algorithm: AlgorithmLevel[];
  'bug-hunt': BugLevel[];
  'complete-code': CompleteLevel[];
  memory: MemoryLevel[];
  lightning: LightningRound[];
  database: DbLevel[];
  binary: BinaryLevel[];
  trace: TraceLevel[];
  gates: GatesLevel[];
  guess: GuessLevel[];
  sort: SortLevel[];
  pattern: PatternLevel[];
  robot: RobotLevel[];
  hanoi: HanoiLevel[];
  graph: GraphLevel[];
  cipher: CipherLevel[];
  rgb: RgbLevel[];
  detective: DetectiveLevel[];
  network: NetworkLevel[];
  'ui-builder': UiLevel[];
  'ai-review': AiReviewLevel[];
  password: PasswordLevel[];
  phishing: PhishingLevel[];
  stack: StackLevel[];
  flow: FlowLevel[];
  pixels: PixelLevel[];
  terminal: TerminalLevel[];
  types: TypesLevel[];
  bst: BstLevel[];
  states: StatesLevel[];
  'natal-treno': SleighLevel[];
  'natal-fabrica': FactoryLevel[];
  'natal-pisca': BlinkLevel[];
  'natal-lista': ListLevel[];
  'natal-rota': RouteLevel[];
  'natal-meias': StockingLevel[];
  'natal-esteira': BeltLevel[];
  'natal-prateleira': ShelfLevel[];
  'natal-biscoitos': MysteryLevel[];
  'natal-golpe': LinkLevel[];
  'natal-sueter': SweaterLevel[];
  'natal-saco': SackLevel[];
  'natal-batalha': BattleLevel[];
  'natal-defesa': DefenseLevel[];
};

export type Content = {
  /** Aulas e provas, juntas (as provas têm `kind: 'assessment'`). */
  lessons: Lesson[];
  terms: Term[];
  professions: Profession[];
  quickChallenges: QuickChallenge[];
  /** Fases de cada jogo, na ordem em que aparecem. */
  levels: Levels;
};

/** O que veio instalado com o app. */
export const bundled: Content = {
  lessons,
  terms,
  professions,
  quickChallenges,
  levels: {
    algorithm: algorithmLevels,
    'bug-hunt': bugHuntLevels,
    'complete-code': completeCodeLevels,
    memory: memoryLevels,
    lightning: lightningRounds,
    database: databaseLevels,
    binary: binaryLevels,
    trace: traceLevels,
    gates: gatesLevels,
    guess: guessLevels,
    sort: sortLevels,
    pattern: patternLevels,
    robot: robotLevels,
    hanoi: hanoiLevels,
    graph: graphLevels,
    cipher: cipherLevels,
    rgb: rgbLevels,
    detective: detectiveLevels,
    network: networkLevels,
    'ui-builder': uiBuilderLevels,
    'ai-review': aiReviewLevels,
    password: passwordLevels,
    phishing: phishingLevels,
    stack: stackLevels,
    flow: flowLevels,
    pixels: pixelLevels,
    terminal: terminalLevels,
    types: typesLevels,
    bst: bstLevels,
    states: statesLevels,
    'natal-treno': trenoLevels,
    'natal-fabrica': fabricaLevels,
    'natal-pisca': piscaLevels,
    'natal-lista': listaLevels,
    'natal-rota': rotaLevels,
    'natal-meias': meiasLevels,
    'natal-esteira': esteiraLevels,
    'natal-prateleira': prateleiraLevels,
    'natal-biscoitos': biscoitosLevels,
    'natal-golpe': golpeLevels,
    'natal-sueter': sueterLevels,
    'natal-saco': sacoLevels,
    'natal-batalha': batalhaLevels,
    'natal-defesa': defesaLevels,
  },
};

export type CatalogRef = { kind: ContentKind; ref: string };
export type CatalogItem = CatalogRef & { data: unknown };
/** O catálogo como o servidor manda: o que está no ar e o que saiu do ar. */
export type ServerCatalog = { items: CatalogItem[]; withdrawn: CatalogRef[] };

/** Tem cara de item do catálogo? (O que vem da rede ou do armazenamento pode chegar estragado.) */
export function isCatalogRef(value: unknown): value is CatalogRef {
  const ref = value as Partial<CatalogRef> | null;
  return !!ref && typeof ref === 'object' && typeof ref.ref === 'string' && CONTENT_KINDS.includes(ref.kind as ContentKind);
}

type WithId = { id: string };

const key =(kind: string, ref: string) => `${kind}:${ref}`;

/** Itens publicados que o app consegue mostrar, separados por coleção. O id vale o do catálogo. */
function accepted(items: CatalogItem[]) {
  const out = {
    lessons: new Map<string, Lesson>(),
    terms: new Map<string, Term>(),
    professions: new Map<string, Profession>(),
    quickChallenges: new Map<string, QuickChallenge>(),
    levels: Object.fromEntries(PLAYABLE_GAMES.map((game) => [game, new Map<string, WithId>()])) as Record<
      PlayableGame,
      Map<string, WithId>
    >,
  };
  for (const item of items) {
    if (contentProblems(item.kind, item.ref, item.data).length > 0) continue;
    const data = item.data as Record<string, unknown>;
    switch (item.kind) {
      case 'lesson':
      case 'assessment':
        // Aula e prova dividem os mesmos ids no app: se as duas tiverem o mesmo, vale a primeira.
        if (!out.lessons.has(item.ref)) out.lessons.set(item.ref, { ...data, id: item.ref } as Lesson);
        break;
      case 'term':
        out.terms.set(item.ref, { ...data, id: item.ref } as Term);
        break;
      case 'profession':
        out.professions.set(item.ref, { ...data, id: item.ref } as Profession);
        break;
      case 'quick_challenge':
        out.quickChallenges.set(item.ref, { ...data, id: item.ref } as QuickChallenge);
        break;
      case 'game_level': {
        const parts = splitLevelRef(item.ref)!;
        out.levels[parts.game].set(parts.level, { ...data, id: parts.level });
        break;
      }
    }
  }
  return out;
}

/** Base sem o que saiu do ar, com a versão publicada no lugar; o que é novo entra no fim. */
function mergeList<T extends WithId>(base: T[], live: Map<string, T>, gone: (item: T) => boolean): T[] {
  const kept = base.filter((item) => !gone(item)).map((item) => live.get(item.id) ?? item);
  const have = new Set(kept.map((item) => item.id));
  return [...kept, ...[...live.values()].filter((item) => !have.has(item.id))];
}

/** Jogo sem fase ou desafio rápido sem pergunta quebraria a tela: nesse caso, fica o que veio com o app. */
const orBase = <T>(merged: T[], base: T[]) => (merged.length > 0 ? merged : base);

export function mergeCatalog(base: Content, server: ServerCatalog): Content {
  const live = accepted(server.items);
  const gone = new Set(server.withdrawn.map((r) => key(r.kind, r.ref)));
  const levels = (game: PlayableGame) =>
    orBase(
      mergeList<WithId>(base.levels[game], live.levels[game], (level) => gone.has(key('game_level', `${game}:${level.id}`))),
      base.levels[game],
    );
  return {
    lessons: mergeList(base.lessons, live.lessons, (lesson) => gone.has(key(lesson.kind, lesson.id))),
    terms: mergeList(base.terms, live.terms, (term) => gone.has(key('term', term.id))),
    professions: mergeList(base.professions, live.professions, (p) => gone.has(key('profession', p.id))),
    quickChallenges: orBase(
      mergeList(base.quickChallenges, live.quickChallenges, (q) => gone.has(key('quick_challenge', q.id))),
      base.quickChallenges,
    ),
    levels: {
      algorithm: levels('algorithm') as AlgorithmLevel[],
      'bug-hunt': levels('bug-hunt') as BugLevel[],
      'complete-code': levels('complete-code') as CompleteLevel[],
      memory: levels('memory') as MemoryLevel[],
      lightning: levels('lightning') as LightningRound[],
      database: levels('database') as DbLevel[],
      binary: levels('binary') as BinaryLevel[],
      trace: levels('trace') as TraceLevel[],
      gates: levels('gates') as GatesLevel[],
      guess: levels('guess') as GuessLevel[],
      sort: levels('sort') as SortLevel[],
      pattern: levels('pattern') as PatternLevel[],
      robot: levels('robot') as RobotLevel[],
      hanoi: levels('hanoi') as HanoiLevel[],
      graph: levels('graph') as GraphLevel[],
      cipher: levels('cipher') as CipherLevel[],
      rgb: levels('rgb') as RgbLevel[],
      detective: levels('detective') as DetectiveLevel[],
      network: levels('network') as NetworkLevel[],
      'ui-builder': levels('ui-builder') as UiLevel[],
      'ai-review': levels('ai-review') as AiReviewLevel[],
      password: levels('password') as PasswordLevel[],
      phishing: levels('phishing') as PhishingLevel[],
      stack: levels('stack') as StackLevel[],
      flow: levels('flow') as FlowLevel[],
      pixels: levels('pixels') as PixelLevel[],
      terminal: levels('terminal') as TerminalLevel[],
      types: levels('types') as TypesLevel[],
      bst: levels('bst') as BstLevel[],
      states: levels('states') as StatesLevel[],
      'natal-treno': levels('natal-treno') as SleighLevel[],
      'natal-fabrica': levels('natal-fabrica') as FactoryLevel[],
      'natal-pisca': levels('natal-pisca') as BlinkLevel[],
      'natal-lista': levels('natal-lista') as ListLevel[],
      'natal-rota': levels('natal-rota') as RouteLevel[],
      'natal-meias': levels('natal-meias') as StockingLevel[],
      'natal-esteira': levels('natal-esteira') as BeltLevel[],
      'natal-prateleira': levels('natal-prateleira') as ShelfLevel[],
      'natal-biscoitos': levels('natal-biscoitos') as MysteryLevel[],
      'natal-golpe': levels('natal-golpe') as LinkLevel[],
      'natal-sueter': levels('natal-sueter') as SweaterLevel[],
      'natal-saco': levels('natal-saco') as SackLevel[],
      'natal-batalha': levels('natal-batalha') as BattleLevel[],
      'natal-defesa': levels('natal-defesa') as DefenseLevel[],
    },
  };
}

// ── O que precisa ser guardado ─────────────────────────────────────

/** JSON com as chaves em ordem: dois objetos iguais dão o mesmo texto (o servidor pode reordenar as chaves). */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    const object = value as Record<string, unknown>;
    const fields = Object.keys(object)
      .filter((k) => object[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical(object[k])}`);
    return `{${fields.join(',')}}`;
  }
  return JSON.stringify(value);
}

let bundledTexts: Map<string, string> | null = null;

/** O conteúdo instalado, item por item, no mesmo formato do catálogo do servidor. */
function bundledByKey(): Map<string, string> {
  bundledTexts ??= new Map(buildCatalog().map((item) => [key(item.kind, item.ref), canonical(item.data)]));
  return bundledTexts;
}

/**
 * Uma marca do conteúdo instalado. Se o app for atualizado com outro conteúdo, o que estava
 * guardado foi comparado com o conteúdo antigo — então o catálogo é baixado inteiro de novo.
 */
export function bundleFingerprint(): string {
  let hash = 0x811c9dc5;
  let length = 0;
  for (const [id, text] of bundledByKey()) {
    for (const part of [id, text]) {
      length += part.length;
      for (let i = 0; i < part.length; i++) hash = Math.imul(hash ^ part.charCodeAt(i), 0x01000193);
    }
  }
  return `${length.toString(36)}-${(hash >>> 0).toString(36)}`;
}

/**
 * Só o que este aparelho precisa guardar do catálogo do servidor: itens no formato certo que
 * são novos ou diferentes do que veio com o app, e o que saiu do ar. (Quase todo o catálogo
 * costuma ser igual ao instalado; guardar tudo de novo só ocuparia espaço.)
 */
export function trimCatalog(server: ServerCatalog): ServerCatalog {
  const installed = bundledByKey();
  return {
    items: server.items.filter(
      (item) =>
        contentProblems(item.kind, item.ref, item.data).length === 0 &&
        installed.get(key(item.kind, item.ref)) !== canonical(item.data),
    ),
    withdrawn: server.withdrawn,
  };
}

// ── Estado atual ───────────────────────────────────────────────────

let current: Content = bundled;
const listeners = new Set<() => void>();

/** O conteúdo de agora (fora de componentes; em telas, prefira `useContent`). */
export const content = (): Content => current;

/** Aplica o catálogo do servidor por cima do conteúdo instalado (`null` volta ao instalado). */
export function applyCatalog(server: ServerCatalog | null) {
  current = server ? mergeCatalog(bundled, server) : bundled;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** O conteúdo de agora; a tela é redesenhada quando o catálogo muda. */
export const useContent = (): Content => useSyncExternalStore(subscribe, content, content);

export const lessonById = (id: string): Lesson | undefined => current.lessons.find((l) => l.id === id);
export const termById = (id: string): Term | undefined => current.terms.find((t) => t.id === id);
export const professionById = (id: string): Profession | undefined => current.professions.find((p) => p.id === id);

/** Provas e checkpoints, na ordem em que aparecem em Aprender. */
export const assessmentsOf = (all: Content): Lesson[] => all.lessons.filter((l) => l.kind === 'assessment');

/** Fases de um jogo pelo id dele (`undefined` para jogos que ainda não têm fases). */
export const levelsOf = (all: Content, game: string): (WithId & { xp: number })[] | undefined =>
  (all.levels as Record<string, (WithId & { xp: number })[] | undefined>)[game];
