/**
 * Tudo o que o app pode ler em voz alta, já dividido nos trechos que a voz do servidor pede.
 *
 * Serve para gerar os áudios da voz do app de antemão: no plano gratuito, o servidor não tem
 * força para gerar voz, então só entrega o que já está no banco (ver docs/deploy.md, "Voz do
 * app no plano gratuito"). A lista sai daqui com `SPEECH_TEXTS_OUT=<arquivo> jest speechTexts`
 * e vai para `python -m kivo_api.speech_warm <arquivo>`.
 *
 * Os textos vêm das mesmas funções que as telas usam (domain/spoken.ts, domain/lessonSpeech.ts):
 * o que falta aqui é lido pela voz do aparelho, sem quebrar nada.
 */
import { sumText } from '@/domain/games/binary';
import { keyExample } from '@/domain/games/cipher';
import { combinations, evaluate, valuesText } from '@/domain/games/gates';
import { cheapest, type GraphMap, pathCost } from '@/domain/games/graph';
import { minMoves } from '@/domain/games/hanoi';
import { CHANNELS, hex, rgbText } from '@/domain/games/rgb';
import { MAX_UI_BLOCKS } from '@/domain/games/uiBuilder';
import { inversions } from '@/domain/games/sort';
import { build, insertValue, route } from '@/domain/games/bst';
import { opText } from '@/domain/games/stack';
import { claimText, liarsRule } from '@/domain/games/natal/biscoitos';
import { beltLines } from '@/domain/games/natal/esteira';
import { speechFor } from '@/domain/lessonSpeech';
import { plainText } from '@/domain/richText';
import { spoken } from '@/domain/spoken';
import { TEACHING } from '@/domain/teaching';
import { serverChunks, type SpeechLang } from '@/lib/voices';

import { algorithmLevels } from './algorithmLevels';
import { bugHuntLevels } from './bugHuntLevels';
import { completeCodeLevels } from './completeCodeLevels';
import { binaryLevels } from './binaryLevels';
import { databaseLevels } from './databaseLevels';
import { traceLevels } from './traceLevels';
import { cipherLevels } from './cipherLevels';
import { detectiveLevels } from './detectiveLevels';
import { gatesLevels } from './gatesLevels';
import { graphLevels } from './graphLevels';
import { guessLevels } from './guessLevels';
import { hanoiLevels } from './hanoiLevels';
import { aiReviewLevels } from './aiReviewLevels';
import { bstLevels } from './bstLevels';
import { flowLevels } from './flowLevels';
import { passwordLevels } from './passwordLevels';
import { phishingLevels } from './phishingLevels';
import { pixelLevels } from './pixelLevels';
import { stackLevels } from './stackLevels';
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
import { terminalLevels } from './terminalLevels';
import { typesLevels } from './typesLevels';
import { networkLevels } from './networkLevels';
import { patternLevels } from './patternLevels';
import { uiBuilderLevels } from './uiBuilderLevels';
import { rgbLevels } from './rgbLevels';
import { robotLevels } from './robotLevels';
import { sortLevels } from './sortLevels';
import { diagnosisQuestions } from './diagnosis';
import { terms } from './dictionary';
import { legalDocs } from './legal';
import { lessons } from './lessons';
import { lightningRounds } from './lightningRounds';
import { memoryLevels } from './memoryLevels';
import { videoChecks } from './videoChecks';
import { videoTexts } from './videoLessons';
import { episodeTexts } from '@/domain/episode';

export type SpeechText = { lang: SpeechLang; text: string };

/** Quantas contagens acima do mínimo (trocas, movimentos, chutes) ganham áudio pronto. */
const EXTRA_COUNTS = 25;
/**
 * As alternativas em cada posição: o app sorteia a ordem (lib/random), e "Opção 2: …" muda com
 * a posição. Girar a lista põe cada alternativa em cada lugar, e cada frase ganha o seu áudio.
 */
const rotations = <T extends { options: readonly unknown[] }>(item: T): T[] =>
  item.options.map((_, k) => ({ ...item, options: [...item.options.slice(k), ...item.options.slice(0, k)] }));
const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/** Todos os caminhos sem repetir ponto, da largada até a chegada. */
function paths(map: GraphMap): string[][] {
  const out: string[][] = [];
  const walk = (path: string[]) => {
    const here = path[path.length - 1];
    if (here === map.end) return void out.push(path);
    for (const e of map.edges) {
      const next = e.from === here ? e.to : e.to === here ? e.from : null;
      if (next !== null && !path.includes(next)) walk([...path, next]);
    }
  };
  walk([map.start]);
  return out;
}

/** "Verde", "Vermelho e Azul"…: cada grupo de canais que pode estar fora da cor pedida. */
const channelGroups = () =>
  range(1, 7).map((mask) => {
    const names = CHANNELS.filter((_, i) => (mask >> i) & 1);
    return names.length <= 1 ? names[0] : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
  });

/** Os textos inteiros, como cada botão "Ouvir" os entrega (antes de dividir). */
export function listenTexts(): SpeechText[] {
  const pt: string[] = [spoken.sample, ...videoTexts()];
  const other: SpeechText[] = [];
  const feedback = (title: string, body: string) => pt.push(spoken.feedback(title, body));

  for (const lesson of lessons) {
    const assessment = lesson.kind === 'assessment';
    for (const step of lesson.steps) {
      if (step.kind === 'choice') for (const turned of rotations(step)) pt.push(speechFor(lesson, turned));
      else pt.push(speechFor(lesson, step));
      if (step.kind === 'explain' && step.analogy) pt.push(step.analogy);
      if (!('explanation' in step)) continue;
      // O título muda com a idade (domain/teaching); cada um é uma frase com o seu áudio.
      for (const style of Object.values(TEACHING)) {
        feedback(style.right, step.explanation);
        feedback(style.wrong, step.explanation);
        if (step.kind !== 'choice') continue;
        for (const option of step.options) {
          if (option.feedback) feedback(style.wrong, spoken.lesson.body(step.explanation, option.feedback, assessment));
        }
      }
    }
  }

  for (const term of terms) {
    pt.push(spoken.term.simple(term), spoken.term.technical(term), term.name);
    other.push(
      { lang: 'en-US', text: term.translations.en },
      { lang: 'es-ES', text: term.translations.es },
      { lang: 'fr-FR', text: term.translations.fr },
      { lang: 'zh-CN', text: term.translations.zh.hanzi },
    );
  }

  for (const level of algorithmLevels) {
    pt.push(spoken.algorithm.intro(level), level.story);
    feedback(spoken.algorithm.right, level.success);
    const messages = [
      spoken.algorithm.fallback,
      'Revise a posição deste passo.',
      ...level.blocks.map((b) => b.hint),
      ...(level.rules ?? []).map((r) => r.why),
      ...level.solution.map((_, i) => `Faltam ${i + 1} passos.`),
    ];
    for (const message of messages) {
      feedback(spoken.algorithm.almost, message);
      feedback(spoken.hint, message);
    }
  }

  for (const level of bugHuntLevels) {
    pt.push(spoken.bugHunt.level(level, true), spoken.bugHunt.level(level, false));
    for (const hint of level.hints) feedback(spoken.bugHunt.wrongLine, hint);
    for (const fix of level.fixes) {
      if (fix.correct) feedback(spoken.bugHunt.right, spoken.bugHunt.rightBody(fix.why, level.explanation));
      else feedback(spoken.bugHunt.wrongFix, fix.why);
    }
  }

  for (const level of completeCodeLevels) {
    pt.push(spoken.gameIntro(level.title, level.story, spoken.completeCode.tip));
    feedback(spoken.completeCode.right, level.success);
    feedback(spoken.hint, level.hint);
    feedback(spoken.completeCode.almost, spoken.completeCode.almostBody);
  }

  for (const level of memoryLevels) {
    pt.push(spoken.gameIntro(level.title, level.story, spoken.memory.tip));
    feedback(spoken.memory.right, level.success);
  }

  for (const round of lightningRounds) {
    pt.push(spoken.gameIntro(round.title, round.story, spoken.lightning.tip));
    for (const q of round.questions) {
      for (const turned of rotations(q)) pt.push(spoken.lightning.question(turned));
      feedback(spoken.lightning.right, q.explanation);
      feedback(spoken.lightning.wrong, spoken.lightning.answerWas(q));
      feedback(spoken.lightning.timeUp, spoken.lightning.answerWas(q));
    }
  }

  for (const level of databaseLevels) {
    pt.push(spoken.gameIntro(level.title, level.story, spoken.database.tip));
    feedback(spoken.database.done, level.success);
    for (const q of level.queries) {
      pt.push(spoken.database.query(q));
      feedback(spoken.database.right, q.explanation);
      feedback(spoken.hint, q.hint);
    }
    const rows = level.table.rows.length;
    for (const missing of range(0, rows)) {
      for (const extra of range(0, rows - missing)) {
        if (missing + extra > 0) feedback(spoken.database.wrong, spoken.database.wrongBody(missing, extra));
      }
    }
  }

  for (const level of binaryLevels) {
    pt.push(spoken.gameIntro(level.title, level.story, spoken.binary.tip));
    feedback(spoken.binary.done, level.success);
    for (const t of level.targets) {
      pt.push(spoken.binary.target(t.value));
      feedback(spoken.binary.right, t.explanation);
      feedback(spoken.hint, t.hint);
    }
    // Cada jeito de deixar as lâmpadas acesas (até 8 lâmpadas: 256 jeitos).
    const bits = level.bits;
    for (const mask of range(0, 2 ** bits - 1)) {
      const on = Array.from({ length: bits }, (_, i) => ((mask >> (bits - 1 - i)) & 1) === 1);
      for (const t of level.targets) feedback(spoken.binary.wrong, spoken.binary.wrongBody(sumText(on), t.value));
    }
  }

  for (const level of traceLevels) {
    pt.push(spoken.gameIntro(level.title, level.story, spoken.trace.tip));
    for (const q of level.questions) {
      for (const turned of rotations(q)) pt.push(spoken.trace.question(turned));
      feedback(spoken.trace.right, `${q.explanation} ${spoken.trace.path(q.steps)}`);
      feedback(spoken.hint, q.hint);
    }
    feedback(spoken.trace.wrong, spoken.trace.wrongBody);
  }

  // Jogos de lógica: abertura de cada fase, o que cada desafio pede e os retornos. Os retornos
  // que mudam na partida (contagens, combinações, caminhos) entram em todas as variações
  // possíveis, ou nas mais comuns: cada frase tem o seu áudio.
  const intro = (levels: readonly { title: string; story: string; success: string }[], tip: string) => {
    for (const level of levels) pt.push(spoken.gameIntro(level.title, level.story, tip), level.success);
  };
  intro(gatesLevels, spoken.gates.tip);
  for (const p of gatesLevels.flatMap((l) => l.puzzles)) {
    pt.push(spoken.gates.goal(p));
    feedback(spoken.hint, p.hint);
    for (const values of combinations(p.inputs)) {
      const text = valuesText(p.inputs, values);
      feedback(spoken.gates.right, spoken.gates.solved(text, p.explanation));
      feedback(spoken.gates.wrong, spoken.gates.wrongBody(text, evaluate(p.expr, values)));
    }
  }
  intro(guessLevels, spoken.guess.tip);
  for (const r of guessLevels.flatMap((l) => l.rounds)) {
    pt.push(spoken.guess.ask(r));
    for (const tries of range(1, r.maxTries + EXTRA_COUNTS)) feedback(spoken.guess.right, spoken.guess.solved(r, tries));
  }
  intro(sortLevels, spoken.sort.tip);
  for (const r of sortLevels.flatMap((l) => l.rounds)) {
    const best = inversions(r.values);
    for (const swaps of range(best, best + EXTRA_COUNTS)) feedback(spoken.sort.right, spoken.sort.solved(swaps, best, r.explanation));
  }
  intro(patternLevels, spoken.pattern.tip);
  for (const q of patternLevels.flatMap((l) => l.questions)) {
    for (const turned of rotations(q)) pt.push(spoken.pattern.question(turned));
    feedback(spoken.pattern.right, q.explanation);
    feedback(spoken.pattern.wrong, spoken.pattern.wrongBody);
    feedback(spoken.hint, q.hint);
  }
  intro(robotLevels, spoken.robot.tip);
  for (const m of robotLevels.flatMap((l) => l.maps)) {
    feedback(spoken.hint, m.hint);
    for (const n of range(1, m.maxBlocks)) feedback(spoken.robot.right, spoken.robot.solved(n, m.explanation));
  }
  feedback(spoken.robot.crash, spoken.robot.crashBody);
  feedback(spoken.robot.short, spoken.robot.shortBody);
  intro(hanoiLevels, spoken.hanoi.tip);
  pt.push(spoken.hanoi.illegal);
  for (const level of hanoiLevels) {
    const best = minMoves(level.discs);
    for (const moves of range(best, best + EXTRA_COUNTS)) feedback(spoken.hanoi.right, spoken.hanoi.solved(moves, best));
  }
  intro(graphLevels, spoken.graph.tip);
  for (const m of graphLevels.flatMap((l) => l.maps)) {
    feedback(spoken.hint, m.hint);
    const best = cheapest(m);
    const label = (id: string) => m.nodes.find((n) => n.id === id)?.label ?? id;
    for (const path of paths(m)) {
      const cost = pathCost(m, path);
      if (cost === best) feedback(spoken.graph.right, spoken.graph.solved(path.map(label), cost, m.explanation));
      else feedback(spoken.graph.wrong, spoken.graph.wrongBody(cost));
    }
  }
  intro(cipherLevels, spoken.cipher.tip);
  for (const m of cipherLevels.flatMap((l) => l.messages)) {
    feedback(spoken.hint, m.hint);
    feedback(spoken.cipher.right, spoken.cipher.solved(m.shift, keyExample(m.shift), m.explanation));
  }
  feedback(spoken.cipher.wrong, spoken.cipher.wrongBody);
  intro(rgbLevels, spoken.rgb.tip);
  for (const t of rgbLevels.flatMap((l) => l.targets)) {
    pt.push(spoken.rgb.target(t, hex(t.rgb)));
    feedback(spoken.rgb.right, spoken.rgb.solved(t.name, hex(t.rgb), t.explanation));
    feedback(spoken.hint, `Pedido: ${rgbText(t.rgb)}.`);
  }
  for (const channels of channelGroups()) feedback(spoken.rgb.wrong, spoken.rgb.wrongBody(channels));
  intro(detectiveLevels, spoken.detective.tip);
  for (const k of detectiveLevels.flatMap((l) => l.cases)) {
    pt.push(spoken.detective.question(k));
    feedback(spoken.detective.right, k.explanation);
    feedback(spoken.hint, k.hint);
  }
  feedback(spoken.detective.wrong, spoken.detective.wrongBody);
  intro(networkLevels, spoken.network.tip);
  for (const p of networkLevels.flatMap((l) => l.packets)) {
    pt.push(spoken.network.question(p));
    feedback(spoken.network.right, p.explanation);
    feedback(spoken.hint, p.hint);
  }
  feedback(spoken.network.wrong, spoken.network.wrongBody);
  intro(uiBuilderLevels, spoken.uiBuilder.tip);
  for (const s of uiBuilderLevels.flatMap((l) => l.screens)) {
    pt.push(s.brief);
    feedback(spoken.uiBuilder.right, s.explanation);
    feedback(spoken.hint, s.hint);
  }
  feedback(spoken.uiBuilder.wrong, spoken.uiBuilder.wrongStart);
  for (let n = 1; n < MAX_UI_BLOCKS; n++) feedback(spoken.uiBuilder.wrong, spoken.uiBuilder.wrongBody(n));
  intro(aiReviewLevels, spoken.aiReview.tip);
  for (const k of aiReviewLevels.flatMap((l) => l.cases)) {
    for (const turned of rotations(k)) pt.push(spoken.aiReview.question(turned));
    feedback(spoken.aiReview.right, k.explanation);
    feedback(spoken.hint, k.hint);
  }
  feedback(spoken.aiReview.wrong, spoken.aiReview.wrongBody);

  // Jogos 22 a 30: o que cada um pergunta, os retornos e as dicas.
  const retornos = (right: string, explanation: string, hint: string, wrong?: string, wrongBody?: string) => {
    feedback(right, explanation);
    feedback(spoken.hint, hint);
    if (wrong && wrongBody) feedback(wrong, wrongBody);
  };
  intro(passwordLevels, spoken.password.tip);
  for (const r of passwordLevels.flatMap((l) => l.rounds)) {
    for (const turned of rotations(r)) pt.push(spoken.password.question(turned));
    retornos(spoken.password.right, r.explanation, r.hint, spoken.password.wrong, spoken.password.wrongBody);
  }
  intro(phishingLevels, spoken.phishing.tip);
  for (const m of phishingLevels.flatMap((l) => l.messages)) {
    pt.push(spoken.phishing.question(m));
    retornos(spoken.phishing.right, m.explanation, m.hint, spoken.phishing.wrong, spoken.phishing.wrongBody);
  }
  intro(stackLevels, spoken.stack.tip);
  for (const p of stackLevels.flatMap((l) => l.puzzles)) {
    pt.push(spoken.stack.question(p.mode, p.ops.map((op) => opText(p.mode, op))));
    retornos(spoken.stack.right, p.explanation, p.hint, spoken.stack.wrong, spoken.stack.wrongBody);
  }
  intro(flowLevels, spoken.flow.tip);
  for (const chart of flowLevels.flatMap((l) => l.charts)) {
    pt.push(spoken.flow.input(chart.input), ...chart.nodes.filter((n) => n.kind === 'decision').map((n) => n.text));
    retornos(spoken.flow.right, chart.explanation, chart.hint, spoken.flow.wrong, spoken.flow.wrongBody);
  }
  intro(pixelLevels, spoken.pixels.tip);
  for (const art of pixelLevels.flatMap((l) => l.arts)) {
    pt.push(spoken.pixels.question(art.name, art.rows));
    retornos(spoken.pixels.right, art.explanation, art.hint, spoken.pixels.wrong, spoken.pixels.wrongBody);
  }
  intro(terminalLevels, spoken.terminal.tip);
  for (const t of terminalLevels.flatMap((l) => l.tasks)) {
    pt.push(t.ask);
    retornos(spoken.terminal.right, t.explanation, t.hint, spoken.terminal.wrong, spoken.terminal.wrongBody);
  }
  intro(typesLevels, spoken.types.tip);
  for (const r of typesLevels.flatMap((l) => l.rounds)) {
    pt.push(...r.values.map((v) => spoken.types.question(v.text)));
    retornos(spoken.types.right, r.explanation, r.hint, spoken.types.wrong, spoken.types.wrongBody);
  }
  intro(bstLevels, spoken.bst.tip);
  for (const r of bstLevels.flatMap((l) => l.rounds)) {
    // Cada número novo passa pelos nós do caminho, na árvore que cresce a cada inserção.
    let tree = build(r.tree);
    for (const value of r.insert) {
      pt.push(...route(tree, value).map((s) => spoken.bst.ask(value, s.node.value)));
      tree = insertValue(tree, value);
    }
    retornos(spoken.bst.right, r.explanation, r.hint, spoken.bst.wrong, spoken.bst.wrongBody);
  }
  intro(statesLevels, spoken.states.tip);
  for (const m of statesLevels.flatMap((l) => l.machines)) {
    pt.push(spoken.states.question(m.ask, m.states.find((st) => st.id === m.start)?.label ?? m.start));
    feedback(spoken.states.right, m.explanation);
  }

  // Especial de Natal.
  const natal = spoken.natal;
  intro(trenoLevels, natal.treno.tip);
  for (const m of trenoLevels.flatMap((l) => l.maps)) {
    retornos(natal.treno.right, natal.treno.solved(m.solution.blocks.length, m.explanation), m.hint);
  }
  for (const [title, body] of [
    [natal.treno.crash, natal.treno.crashBody],
    [natal.treno.out, natal.treno.outBody],
    [natal.treno.miss, natal.treno.missBody],
    [natal.treno.short, natal.treno.shortBody],
  ]) {
    feedback(title, body);
  }
  intro(fabricaLevels, natal.fabrica.tip);
  for (const m of fabricaLevels.flatMap((l) => l.machines)) {
    pt.push(natal.fabrica.question(m.ask, m.examples));
    retornos(natal.fabrica.right, m.explanation, m.hint, natal.fabrica.wrong, natal.fabrica.wrongBody);
  }
  intro(piscaLevels, natal.pisca.tip);
  for (const p of piscaLevels.flatMap((l) => l.puzzles)) {
    retornos(natal.pisca.right, p.explanation, p.hint, natal.pisca.wrong, natal.pisca.wrongBody);
  }
  intro(listaLevels, natal.lista.tip);
  for (const q of listaLevels.flatMap((l) => l.queries)) {
    pt.push(q.ask);
    retornos(natal.lista.right, q.explanation, q.hint, natal.lista.wrong, natal.lista.wrongBody);
  }
  intro(rotaLevels, natal.rota.tip);
  for (const m of rotaLevels.flatMap((l) => l.maps)) {
    retornos(natal.rota.right, m.explanation, m.hint, natal.rota.stuck, natal.rota.stuckBody);
  }
  intro(meiasLevels, natal.meias.tip);
  for (const p of meiasLevels.flatMap((l) => l.programs)) {
    pt.push(p.lines.join('. '));
    retornos(natal.meias.right, p.explanation, p.hint, natal.meias.wrong, natal.meias.wrongBody);
  }
  intro(esteiraLevels, natal.esteira.tip);
  for (const b of esteiraLevels.flatMap((l) => l.belts)) {
    pt.push(beltLines(b).join('. '));
    retornos(natal.esteira.right, b.explanation, b.hint);
  }
  intro(prateleiraLevels, natal.prateleira.tip);
  for (const p of prateleiraLevels.flatMap((l) => l.programs)) {
    pt.push(p.lines.join('. '));
    retornos(natal.prateleira.right, p.explanation, p.hint, natal.prateleira.wrong, natal.prateleira.wrongBody);
  }
  intro(biscoitosLevels, natal.biscoitos.tip);
  for (const m of biscoitosLevels.flatMap((l) => l.mysteries)) {
    const names = Object.fromEntries(m.suspects.map((x) => [x.id, x.name]));
    const rule = liarsRule(m.liars, m.statements.length);
    pt.push(
      `${m.suspects
        .map((x) => {
          const st = m.statements.find((y) => y.by === x.id);
          return st ? `${x.name} diz: ${claimText(st.claim, x.id, names)}` : `${x.name} ficou quieto.`;
        })
        .join(' ')} ${rule} Quem comeu os biscoitos?`,
    );
    retornos(natal.biscoitos.right, m.explanation, m.hint);
  }
  intro(golpeLevels, natal.golpe.tip);
  for (const k of golpeLevels.flatMap((l) => l.cases)) {
    pt.push(natal.golpe.question(k.from, k.message, k.url));
    retornos(natal.golpe.right, k.explanation, k.hint, natal.golpe.wrong, k.explanation);
  }
  feedback(natal.golpe.ownerWrong, natal.golpe.ownerWrongBody);
  intro(sueterLevels, natal.sueter.tip);
  for (const sw of sueterLevels.flatMap((l) => l.sweaters)) {
    pt.push(`${sw.name}. ${sw.rows.map((r, i) => `Linha ${i + 1}: ${r}`).join('. ')}.`);
    retornos(natal.sueter.right, sw.explanation, sw.hint, natal.sueter.wrong, natal.sueter.wrongBody);
  }
  intro(sacoLevels, natal.saco.tip);
  for (const sk of sacoLevels.flatMap((l) => l.sacks)) {
    retornos(natal.saco.right, sk.explanation, sk.hint);
  }
  intro(batalhaLevels, natal.batalha.tip);
  for (const b of batalhaLevels.flatMap((l) => l.battles)) {
    retornos(natal.batalha.right, b.explanation, b.hint, natal.batalha.wrong, natal.batalha.wrongBody);
  }
  intro(defesaLevels, natal.defesa.tip);
  for (const d of defesaLevels) {
    retornos(natal.defesa.right, d.explanation, d.hint, natal.defesa.wrong, natal.defesa.wrongBody);
  }

  // "Entendeu?" das videoaulas: a pergunta com as alternativas em cada posição, e o retorno com
  // o título de cada idade.
  for (const check of Object.values(videoChecks).flat()) {
    for (const turned of rotations(check)) pt.push(spoken.check.question(turned));
    for (const style of Object.values(TEACHING)) {
      feedback(style.right, check.explanation);
      feedback(style.wrong, check.explanation);
    }
  }

  // Episódios das videoaulas: abertura, "neste episódio", pausas, retornos e o próximo episódio.
  pt.push(...episodeTexts(rotations));

  for (const q of diagnosisQuestions) pt.push(spoken.diagnosis(q));

  for (const page of Object.values(legalDocs)) {
    pt.push(spoken.legal.intro(page), ...page.sections.map(spoken.legal.section));
  }

  return [...pt.map((text): SpeechText => ({ lang: 'pt-BR', text })), ...other];
}

/**
 * Os trechos, sem repetidos, na forma em que o app os pede ao servidor: o mesmo caminho do
 * botão "Ouvir" (sem a marcação das aulas, limpo e dividido).
 */
export function speechChunks(): SpeechText[] {
  const seen = new Set<string>();
  const out: SpeechText[] = [];
  for (const { lang, text } of listenTexts()) {
    for (const chunk of serverChunks(plainText(text), lang)) {
      const key = `${lang}|${chunk}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ lang, text: chunk });
    }
  }
  return out;
}
