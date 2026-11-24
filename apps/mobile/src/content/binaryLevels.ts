import type { BinaryLevel } from '@/domain/games/binary';

/** Fases de "Código Binário": 3 lâmpadas → 4 → 5 → um byte inteiro (8). */
export const binaryLevels: BinaryLevel[] = [
  {
    id: 'lampadas',
    title: 'Fase 1 · Três lâmpadas',
    concept: 'O valor de cada posição',
    conceptId: 'binario',
    story:
      'O computador guarda números com interruptores que só ficam ligados ou desligados. Cada lâmpada vale o dobro da que está à direita. Acenda as que somam o número pedido.',
    bits: 3,
    targets: [
      {
        id: 'dois',
        value: 2,
        hint: 'Uma lâmpada sozinha já vale 2. Leia o número embaixo de cada uma.',
        explanation: 'A lâmpada do meio vale 2. Em binário, 2 se escreve 010.',
      },
      {
        id: 'cinco',
        value: 5,
        hint: '5 é 4 + 1. Quais lâmpadas valem 4 e 1?',
        explanation: '4 + 1 = 5. As lâmpadas das pontas acesas e a do meio apagada: 101.',
      },
      {
        id: 'sete',
        value: 7,
        hint: '7 é o maior número que 3 lâmpadas conseguem formar.',
        explanation: '4 + 2 + 1 = 7, todas acesas: 111. Com 3 lâmpadas dá para formar de 0 a 7, que são 8 números.',
      },
    ],
    success: 'Cada lâmpada é um bit: 1 quando está acesa, 0 quando está apagada. Juntos, os bits formam qualquer número.',
    xp: 20,
  },
  {
    id: 'quatro',
    title: 'Fase 2 · Quatro lâmpadas',
    concept: 'Somar posições',
    conceptId: 'binario',
    story: 'Entrou uma lâmpada nova, à esquerda. Ela vale 8, o dobro da vizinha. Monte cada número somando lâmpadas.',
    bits: 4,
    targets: [
      {
        id: 'seis',
        value: 6,
        hint: '6 é 4 + 2. A lâmpada do 8 fica apagada.',
        explanation: '4 + 2 = 6. Em binário: 0110.',
      },
      {
        id: 'nove',
        value: 9,
        hint: 'Comece pela maior lâmpada que cabe no 9. Quanto falta depois dela?',
        explanation: '8 + 1 = 9. Em binário: 1001. Começar pela maior lâmpada que cabe é o jeito mais rápido.',
      },
      {
        id: 'doze',
        value: 12,
        hint: '12 é 8 + 4.',
        explanation: '8 + 4 = 12. Em binário: 1100.',
      },
      {
        id: 'quinze',
        value: 15,
        hint: 'Some todas as lâmpadas: 8 + 4 + 2 + 1.',
        explanation: '8 + 4 + 2 + 1 = 15: 1111. Quatro bits contam de 0 a 15.',
      },
    ],
    success: 'Pegar a maior lâmpada que cabe e seguir com o que falta é o jeito de transformar qualquer número em binário.',
    xp: 20,
  },
  {
    id: 'idades',
    title: 'Fase 3 · Idades em binário',
    concept: 'Números maiores',
    conceptId: 'binario',
    story: 'Agora são 5 lâmpadas, e a nova vale 16. Escreva em binário as idades da turma.',
    bits: 5,
    targets: [
      {
        id: 'dez',
        value: 10,
        hint: '10 é 8 + 2.',
        explanation: '8 + 2 = 10. Em binário: 01010.',
      },
      {
        id: 'treze',
        value: 13,
        hint: 'Comece pelo 8. Faltam 5, e 5 é 4 + 1.',
        explanation: '8 + 4 + 1 = 13. Em binário: 01101.',
      },
      {
        id: 'dezessete',
        value: 17,
        hint: '17 passa de 16. Acenda o 16 e veja quanto falta.',
        explanation: '16 + 1 = 17. Em binário: 10001.',
      },
      {
        id: 'vinte-e-um',
        value: 21,
        hint: 'Depois do 16, faltam 5.',
        explanation: '16 + 4 + 1 = 21. Em binário: 10101.',
      },
    ],
    success: 'Cada lâmpada a mais dobra a quantidade de números que dá para escrever: 5 bits contam de 0 a 31.',
    xp: 25,
  },
  {
    id: 'byte',
    title: 'Fase 4 · Um byte inteiro',
    concept: 'Bits e bytes',
    conceptId: 'binario',
    story: 'Oito bits juntos formam um byte, a unidade que mede arquivos e memória. Use as 8 lâmpadas.',
    bits: 8,
    targets: [
      {
        id: 'sessenta-e-quatro',
        value: 64,
        hint: 'Existe uma lâmpada que vale exatamente 64.',
        explanation: 'Só a lâmpada 64 acesa: 01000000.',
      },
      {
        id: 'quarenta-e-dois',
        value: 42,
        hint: 'Comece pelo 32. Faltam 10, que é 8 + 2.',
        explanation: '32 + 8 + 2 = 42. Em binário: 00101010.',
      },
      {
        id: 'cem',
        value: 100,
        hint: 'Comece pelo 64. Faltam 36, que é 32 + 4.',
        explanation: '64 + 32 + 4 = 100. Em binário: 01100100.',
      },
      {
        id: 'maximo',
        value: 255,
        hint: 'É o maior número que um byte guarda.',
        explanation: 'Todas acesas: 128 + 64 + 32 + 16 + 8 + 4 + 2 + 1 = 255. Por isso tanta coisa no computador vai de 0 a 255, como as cores das telas.',
      },
    ],
    success: 'Um byte guarda números de 0 a 255. Uma foto, uma música ou esta tela são milhões de bytes como esse.',
    xp: 30,
  },
];
