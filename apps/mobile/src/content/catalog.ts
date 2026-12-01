/**
 * O conteúdo do app no formato do catálogo do servidor (services/api: tabela content_items).
 *
 * `services/api/src/kivo_api/catalog.json` é gerado daqui e importado com
 * `python -m kivo_api.seed`. O teste `catalog.test.ts` falha se os dois ficarem diferentes;
 * depois de mudar o conteúdo, gere de novo com UPDATE_CATALOG=1 (ver apps/admin/README.md).
 */
import { algorithmLevels } from './algorithmLevels';
import { binaryLevels } from './binaryLevels';
import { bugHuntLevels } from './bugHuntLevels';
import { completeCodeLevels } from './completeCodeLevels';
import { databaseLevels } from './databaseLevels';
import { terms } from './dictionary';
import { lessons } from './lessons';
import { lightningRounds } from './lightningRounds';
import { memoryLevels } from './memoryLevels';
import { professions } from './professions';
import { quickChallenges } from './quickChallenges';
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

export type CatalogKind = 'lesson' | 'assessment' | 'game_level' | 'term' | 'profession' | 'quick_challenge';
export type CatalogItem = { kind: CatalogKind; ref: string; title: string; data: unknown };

const item = (kind: CatalogKind, ref: string, title: string, data: unknown): CatalogItem => ({ kind, ref, title, data });

/** Fases de um jogo: o id no catálogo (e nos eventos de progresso) é `jogo:fase`. */
const levels = (game: string, list: readonly { id: string; title: string }[]) =>
  list.map((l) => item('game_level', `${game}:${l.id}`, l.title, l));

export function buildCatalog(): CatalogItem[] {
  const all = [
    ...lessons.map((l) => item(l.kind === 'assessment' ? 'assessment' : 'lesson', l.id, l.title, l)),
    ...levels('algorithm', algorithmLevels),
    ...levels('bug-hunt', bugHuntLevels),
    ...levels('complete-code', completeCodeLevels),
    ...levels('memory', memoryLevels),
    ...levels('lightning', lightningRounds),
    ...levels('database', databaseLevels),
    ...levels('binary', binaryLevels),
    ...levels('trace', traceLevels),
    ...levels('gates', gatesLevels),
    ...levels('guess', guessLevels),
    ...levels('sort', sortLevels),
    ...levels('pattern', patternLevels),
    ...levels('robot', robotLevels),
    ...levels('hanoi', hanoiLevels),
    ...levels('graph', graphLevels),
    ...levels('cipher', cipherLevels),
    ...levels('rgb', rgbLevels),
    ...levels('detective', detectiveLevels),
    ...levels('network', networkLevels),
    ...levels('ui-builder', uiBuilderLevels),
    ...levels('ai-review', aiReviewLevels),
    ...levels('password', passwordLevels),
    ...levels('phishing', phishingLevels),
    ...levels('stack', stackLevels),
    ...levels('flow', flowLevels),
    ...levels('pixels', pixelLevels),
    ...levels('terminal', terminalLevels),
    ...levels('types', typesLevels),
    ...levels('bst', bstLevels),
    ...levels('states', statesLevels),
    ...levels('natal-treno', trenoLevels),
    ...levels('natal-fabrica', fabricaLevels),
    ...levels('natal-pisca', piscaLevels),
    ...levels('natal-lista', listaLevels),
    ...levels('natal-rota', rotaLevels),
    ...levels('natal-meias', meiasLevels),
    ...levels('natal-esteira', esteiraLevels),
    ...levels('natal-prateleira', prateleiraLevels),
    ...levels('natal-biscoitos', biscoitosLevels),
    ...levels('natal-golpe', golpeLevels),
    ...levels('natal-sueter', sueterLevels),
    ...levels('natal-saco', sacoLevels),
    ...levels('natal-batalha', batalhaLevels),
    ...levels('natal-defesa', defesaLevels),
    ...terms.map((t) => item('term', t.id, t.name, t)),
    ...professions.map((p) => item('profession', p.id, p.name, p)),
    ...quickChallenges.map((q) => item('quick_challenge', q.id, q.question.slice(0, 200), q)),
  ];
  // Como vai para o JSON: campos `undefined` somem.
  return JSON.parse(JSON.stringify(all)) as CatalogItem[];
}
