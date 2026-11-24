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
import { spoken } from '@/domain/spoken';
import { serverChunks, type SpeechLang } from '@/lib/voices';

import { algorithmLevels } from './algorithmLevels';
import { bugHuntLevels } from './bugHuntLevels';
import { completeCodeLevels } from './completeCodeLevels';
import { binaryLevels } from './binaryLevels';
import { databaseLevels } from './databaseLevels';
import { traceLevels } from './traceLevels';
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
