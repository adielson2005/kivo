import type { BlinkLevel } from '@/domain/games/natal/pisca';

/** Pisca-pisca: a regra de cada lâmpada é um resto de divisão. */
export const piscaLevels: BlinkLevel[] = [
  {
    id: 'par-impar',
    title: 'Pares e ímpares',
    xp: 20,
    concept: 'Padrões e resto da divisão',
    conceptId: 'padroes',
    story:
      'O pisca-pisca da árvore segue um programa. A cada passo do relógio, cada lâmpada confere a sua regra: "passo % 2 == 0" quer dizer que acende quando o passo é par. Olhe o desenho e escolha a regra de cada lâmpada.',
    success: 'O % dá o resto da divisão. Com ele, um programa faz coisas "de 2 em 2" ou "de 3 em 3" sem contar na mão.',
    puzzles: [
      {
        id: 'alternado',
        steps: 6,
        bulbs: [
          { id: 'l1', color: 'vermelho', rule: { every: 2, offset: 0 } },
          { id: 'l2', color: 'verde', rule: { every: 2, offset: 1 } },
        ],
        choices: [
          { every: 1, offset: 0 },
          { every: 2, offset: 0 },
          { every: 2, offset: 1 },
        ],
        hint: 'O relógio começa no passo 0, que é par. Qual lâmpada acende no 0?',
        explanation: 'A vermelha acende nos passos pares (resto 0) e a verde nos ímpares (resto 1): elas se revezam.',
      },
      {
        id: 'sempre-acesa',
        steps: 6,
        bulbs: [
          { id: 'l1', color: 'dourado', rule: { every: 1, offset: 0 } },
          { id: 'l2', color: 'azul', rule: { every: 2, offset: 0 } },
          { id: 'l3', color: 'vermelho', rule: { every: 2, offset: 1 } },
        ],
        choices: [
          { every: 1, offset: 0 },
          { every: 2, offset: 0 },
          { every: 2, offset: 1 },
          { every: 3, offset: 0 },
        ],
        hint: 'Uma lâmpada não apaga nunca. Para as outras, olhe o passo 0.',
        explanation: 'A estrela dourada fica sempre acesa; a azul acende nos pares e a vermelha nos ímpares.',
      },
      {
        id: 'de-quatro',
        steps: 8,
        bulbs: [
          { id: 'l1', color: 'vermelho', rule: { every: 4, offset: 0 } },
          { id: 'l2', color: 'verde', rule: { every: 4, offset: 2 } },
          { id: 'l3', color: 'dourado', rule: { every: 2, offset: 1 } },
        ],
        choices: [
          { every: 2, offset: 0 },
          { every: 2, offset: 1 },
          { every: 4, offset: 0 },
          { every: 4, offset: 2 },
        ],
        hint: 'Conte o espaço entre duas vezes que a vermelha acende. E em que passo ela acende pela primeira vez?',
        explanation: 'A vermelha acende a cada 4 passos começando no 0; a verde também, começando no 2; a dourada, nos ímpares.',
      },
    ],
  },
  {
    id: 'de-tres-em-tres',
    title: 'De três em três',
    xp: 25,
    concept: 'Padrões e resto da divisão',
    conceptId: 'padroes',
    story:
      'Agora o pisca-pisca é mais comprido e as regras usam % 3, % 4 e % 6. Descubra de quanto em quanto cada lâmpada acende e em que passo ela começa.',
    success: 'O resto da divisão sempre se repete: 0, 1, 2, 0, 1, 2… Por isso ele é ótimo para criar padrões.',
    puzzles: [
      {
        id: 'tres-cores',
        steps: 9,
        bulbs: [
          { id: 'l1', color: 'vermelho', rule: { every: 3, offset: 0 } },
          { id: 'l2', color: 'verde', rule: { every: 3, offset: 1 } },
          { id: 'l3', color: 'dourado', rule: { every: 3, offset: 2 } },
        ],
        choices: [
          { every: 2, offset: 0 },
          { every: 3, offset: 0 },
          { every: 3, offset: 1 },
          { every: 3, offset: 2 },
        ],
        hint: 'As três acendem uma de cada vez, em fila. Quem acende no passo 0? E no 1?',
        explanation: 'Resto 0, 1 e 2 de passo por 3: cada lâmpada tem a sua vez, e o desenho se repete a cada 3 passos.',
      },
      {
        id: 'encontro',
        steps: 12,
        bulbs: [
          { id: 'l1', color: 'azul', rule: { every: 3, offset: 0 } },
          { id: 'l2', color: 'branco', rule: { every: 2, offset: 0 } },
          { id: 'l3', color: 'vermelho', rule: { every: 6, offset: 0 } },
        ],
        choices: [
          { every: 2, offset: 0 },
          { every: 3, offset: 0 },
          { every: 6, offset: 0 },
          { every: 6, offset: 3 },
        ],
        hint: 'A vermelha só acende quando a azul e a branca acendem juntas.',
        explanation: 'De 2 em 2 e de 3 em 3 se encontram de 6 em 6: no passo 0 e no passo 6 as três acendem juntas.',
      },
      {
        id: 'festa',
        steps: 12,
        bulbs: [
          { id: 'l1', color: 'verde', rule: { every: 4, offset: 1 } },
          { id: 'l2', color: 'dourado', rule: { every: 3, offset: 2 } },
          { id: 'l3', color: 'vermelho', rule: { every: 6, offset: 5 } },
          { id: 'l4', color: 'azul', rule: { every: 2, offset: 0 } },
        ],
        choices: [
          { every: 2, offset: 0 },
          { every: 3, offset: 2 },
          { every: 4, offset: 1 },
          { every: 4, offset: 3 },
          { every: 6, offset: 5 },
        ],
        hint: 'Para cada lâmpada: em que passo acende pela primeira vez, e quantos passos até acender de novo?',
        explanation: 'Verde: passos 1, 5 e 9 (de 4 em 4). Dourada: 2, 5, 8 e 11 (de 3 em 3). Vermelha: 5 e 11 (de 6 em 6). Azul: os pares.',
      },
    ],
  },
];
