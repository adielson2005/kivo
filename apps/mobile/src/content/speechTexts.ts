/**
 * Tudo o que o app pode ler em voz alta, já dividido nos trechos que a voz do servidor pede.
 *
 * Serve para gerar os áudios da Dora de antemão: no plano gratuito, o servidor não tem
 * força para gerar voz, então só entrega o que já está no banco (ver docs/deploy.md, "Voz da
 * Dora no plano gratuito"). A lista sai daqui com `SPEECH_TEXTS_OUT=<arquivo> jest speechTexts`
 * e vai para `python -m kivo_api.speech_warm <arquivo>`.
 *
 * Os textos vêm das mesmas funções que as telas usam (domain/spoken.ts, domain/lessonSpeech.ts):
 * o que falta aqui é lido pela voz do aparelho, sem quebrar nada.
 */
import { speechFor } from '@/domain/lessonSpeech';
import { plainText } from '@/domain/richText';
import { hex } from '@/domain/games/rgb';
import { spoken } from '@/domain/spoken';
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
import { patternLevels } from './patternLevels';
import { rgbLevels } from './rgbLevels';
import { robotLevels } from './robotLevels';
import { sortLevels } from './sortLevels';
import { diagnosisQuestions } from './diagnosis';
import { terms } from './dictionary';
import { legalDocs } from './legal';
import { lessons } from './lessons';
import { lightningRounds } from './lightningRounds';
import { memoryLevels } from './memoryLevels';

export type SpeechText = { lang: SpeechLang; text: string };

/** Os textos inteiros, como cada botão "Ouvir" os entrega (antes de dividir). */
export function listenTexts(): SpeechText[] {
  const pt: string[] = [spoken.sample];
  const other: SpeechText[] = [];
  const feedback = (title: string, body: string) => pt.push(spoken.feedback(title, body));

  for (const lesson of lessons) {
    const assessment = lesson.kind === 'assessment';
    for (const step of lesson.steps) {
      pt.push(speechFor(lesson, step));
      if (step.kind === 'explain' && step.analogy) pt.push(step.analogy);
      if (!('explanation' in step)) continue;
      feedback(spoken.lesson.right, step.explanation);
      feedback(spoken.lesson.wrong, step.explanation);
      if (step.kind === 'choice') {
        for (const option of step.options) {
          if (option.feedback) feedback(spoken.lesson.wrong, spoken.lesson.body(step.explanation, option.feedback, assessment));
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
      pt.push(spoken.lightning.question(q));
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
  }

  for (const level of binaryLevels) {
    pt.push(spoken.gameIntro(level.title, level.story, spoken.binary.tip));
    feedback(spoken.binary.done, level.success);
    for (const t of level.targets) {
      pt.push(spoken.binary.target(t.value));
      feedback(spoken.binary.right, t.explanation);
      feedback(spoken.hint, t.hint);
    }
  }

  for (const level of traceLevels) {
    pt.push(spoken.gameIntro(level.title, level.story, spoken.trace.tip));
    for (const q of level.questions) {
      pt.push(spoken.trace.question(q));
      feedback(spoken.trace.right, `${q.explanation} ${spoken.trace.path(q.steps)}`);
      feedback(spoken.hint, q.hint);
    }
    feedback(spoken.trace.wrong, spoken.trace.wrongBody);
  }

  // Jogos de lógica: abertura de cada fase, o que cada desafio pede e os retornos fixos.
  const intro = (levels: readonly { title: string; story: string }[], tip: string) => {
    for (const level of levels) pt.push(spoken.gameIntro(level.title, level.story, tip));
  };
  intro(gatesLevels, spoken.gates.tip);
  for (const p of gatesLevels.flatMap((l) => l.puzzles)) {
    pt.push(spoken.gates.goal(p));
    feedback(spoken.hint, p.hint);
  }
  intro(guessLevels, spoken.guess.tip);
  for (const r of guessLevels.flatMap((l) => l.rounds)) pt.push(spoken.guess.ask(r));
  intro(sortLevels, spoken.sort.tip);
  intro(patternLevels, spoken.pattern.tip);
  for (const q of patternLevels.flatMap((l) => l.questions)) {
    pt.push(spoken.pattern.question(q));
    feedback(spoken.pattern.right, q.explanation);
    feedback(spoken.pattern.wrong, spoken.pattern.wrongBody);
    feedback(spoken.hint, q.hint);
  }
  intro(robotLevels, spoken.robot.tip);
  for (const m of robotLevels.flatMap((l) => l.maps)) feedback(spoken.hint, m.hint);
  feedback(spoken.robot.crash, spoken.robot.crashBody);
  feedback(spoken.robot.short, spoken.robot.shortBody);
  intro(hanoiLevels, spoken.hanoi.tip);
  intro(graphLevels, spoken.graph.tip);
  for (const m of graphLevels.flatMap((l) => l.maps)) feedback(spoken.hint, m.hint);
  intro(cipherLevels, spoken.cipher.tip);
  for (const m of cipherLevels.flatMap((l) => l.messages)) feedback(spoken.hint, m.hint);
  feedback(spoken.cipher.wrong, spoken.cipher.wrongBody);
  intro(rgbLevels, spoken.rgb.tip);
  for (const t of rgbLevels.flatMap((l) => l.targets)) pt.push(spoken.rgb.target(t, hex(t.rgb)));
  intro(detectiveLevels, spoken.detective.tip);
  for (const k of detectiveLevels.flatMap((l) => l.cases)) {
    pt.push(spoken.detective.question(k));
    feedback(spoken.detective.right, k.explanation);
    feedback(spoken.hint, k.hint);
  }
  feedback(spoken.detective.wrong, spoken.detective.wrongBody);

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
