import type { CodeLang } from '@/domain/highlight';

/** As 3 perguntas do diagnóstico rápido do cadastro (onboarding/diagnosis). */
export type DiagnosisQuestion = { question: string; code?: { lang: CodeLang; lines: string[] }; options: { id: string; text: string }[]; correct: string };

export const diagnosisQuestions: DiagnosisQuestion[] = [
  {
    question: 'O que é um algoritmo?',
    options: [
      { id: 'a', text: 'Uma sequência de passos para resolver um problema' },
      { id: 'b', text: 'Um tipo de computador' },
      { id: 'c', text: 'Um vírus de computador' },
      { id: 'x', text: 'Ainda não sei' },
    ],
    correct: 'a',
  },
  {
    question: 'O que este código mostra na tela?',
    code: { lang: 'python', lines: ['x = 2', 'x = x + 3', 'print(x)'] },
    options: [
      { id: 'a', text: '2' },
      { id: 'b', text: '5' },
      { id: 'c', text: '23' },
      { id: 'x', text: 'Ainda não sei' },
    ],
    correct: 'b',
  },
  {
    question: 'O que esta linha faz em Python?',
    code: { lang: 'python', lines: ['if nota >= 6:'] },
    options: [
      { id: 'a', text: 'Guarda 6 na variável nota' },
      { id: 'b', text: 'Mostra a nota na tela' },
      { id: 'c', text: 'Verifica se a nota é maior ou igual a 6' },
      { id: 'x', text: 'Ainda não sei' },
    ],
    correct: 'c',
  },
];
