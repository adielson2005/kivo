import type { Lesson, LessonStep } from '@/content/lessons';

import { plainText } from './richText';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

/** Linhas de código lidas uma a uma, sem comentários nem linhas vazias. */
function codeLines(lines: string[]) {
  return lines
    .map((l) => l.replace(/#.*$|\/\/.*$/, '').trim())
    .filter(Boolean)
    .join('. ');
}

const sentence = (s: string) => (/[.!?…:]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);

/**
 * O que o botão "Ouvir" lê em cada etapa: título, texto e, nas questões,
 * as opções com letras — na mesma ordem em que aparecem na tela.
 */
export function speechFor(lesson: Lesson, step: LessonStep): string {
  const parts: string[] = [];
  switch (step.kind) {
    case 'intro':
      parts.push(lesson.title, `Objetivo: ${step.objective}`, ...step.outline);
      break;
    case 'explain':
      parts.push(step.title, plainText(step.body));
      break;
    case 'steps':
      parts.push(step.title, ...step.steps.map((s, i) => `Passo ${i + 1}: ${s}`), step.caption);
      break;
    case 'code':
      parts.push(step.title, plainText(step.body), `Código: ${codeLines(step.lines)}`);
      break;
    case 'choice':
      parts.push(step.question);
      if (step.code) parts.push(`Código: ${codeLines(step.code.lines)}`);
      parts.push(...step.options.map((o, i) => `Opção ${LETTERS[i]}: ${o.text}`));
      break;
    case 'truefalse':
      parts.push('Verdadeiro ou falso?', plainText(step.statement));
      break;
    case 'order':
      parts.push(step.prompt, 'Os passos são:', ...step.items.map((i) => i.text));
      break;
    case 'summary':
      parts.push('O que fica desta aula', ...step.points.map(plainText), `Onde usar: ${plainText(step.whereToUse)}`);
      break;
  }
  return parts.map(sentence).join(' ');
}
