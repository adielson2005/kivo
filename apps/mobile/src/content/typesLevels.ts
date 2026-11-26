import type { TypesLevel } from '@/domain/games/types';

/** Que Tipo É?: valores escritos em Python. */
export const typesLevels: TypesLevel[] = [
  {
    id: 'basicos',
    title: 'Os tipos básicos',
    xp: 20,
    concept: 'Tipos de dados',
    conceptId: 'tipos',
    story: 'Cada valor tem um tipo: número inteiro, número com vírgula, texto, verdadeiro ou falso, lista. O tipo diz o que dá para fazer com ele. Diga o tipo de cada valor.',
    success: 'Texto vem entre aspas, número com vírgula usa ponto, True e False são lógicos e colchetes fazem listas.',
    rounds: [
      {
        id: 'primeiros',
        values: [
          { text: '42', type: 'int' },
          { text: '"Ana"', type: 'str' },
          { text: '3.5', type: 'float' },
          { text: 'True', type: 'bool' },
        ],
        hint: 'Aspas fazem texto; ponto no número faz número com vírgula.',
        explanation: '42 é inteiro, "Ana" é texto, 3.5 tem parte quebrada e True é verdadeiro ou falso.',
      },
      {
        id: 'lista',
        values: [
          { text: '[1, 2, 3]', type: 'list' },
          { text: 'False', type: 'bool' },
          { text: '0', type: 'int' },
          { text: '"oi"', type: 'str' },
        ],
        hint: 'Colchetes juntam vários valores.',
        explanation: 'Colchetes fazem lista, False é lógico, 0 é inteiro e "oi" é texto.',
      },
      {
        id: 'negativos',
        values: [
          { text: '-7', type: 'int' },
          { text: '0.1', type: 'float' },
          { text: '["a", "b"]', type: 'list' },
          { text: '""', type: 'str' },
        ],
        hint: 'Aspas vazias ainda são texto: um texto sem nada.',
        explanation: '-7 é inteiro negativo, 0.1 tem vírgula, a lista guarda dois textos e "" é um texto vazio.',
      },
    ],
  },
  {
    id: 'pegadinhas',
    title: 'Pegadinhas',
    xp: 25,
    concept: 'Tipos de dados',
    conceptId: 'tipos',
    story: 'Agora com pegadinhas: o que parece número pode ser texto, e o que parece texto pode ser lógico. Olhe as aspas com atenção.',
    success: 'O que manda é o jeito de escrever: com aspas é texto, mesmo que tenha só números dentro. Esse detalhe causa muito bug.',
    rounds: [
      {
        id: 'aspas',
        values: [
          { text: '"42"', type: 'str' },
          { text: '42.0', type: 'float' },
          { text: '"True"', type: 'str' },
          { text: 'True', type: 'bool' },
        ],
        hint: 'Com aspas é texto, não importa o que tem dentro.',
        explanation: '"42" e "True" são textos; 42.0 é número com vírgula; True sem aspas é lógico.',
      },
      {
        id: 'listas',
        values: [
          { text: '[]', type: 'list' },
          { text: '[True]', type: 'list' },
          { text: '"[1, 2]"', type: 'str' },
          { text: '1e3', type: 'float' },
        ],
        hint: 'Uma lista vazia ainda é uma lista.',
        explanation: 'Colchetes fazem lista, mesmo vazia. Entre aspas vira texto. 1e3 é mil, escrito como número com vírgula.',
      },
      {
        id: 'conta',
        values: [
          { text: '7 / 2', type: 'float' },
          { text: '7 // 2', type: 'int' },
          { text: '3 > 2', type: 'bool' },
          { text: '"a" + "b"', type: 'str' },
        ],
        hint: 'O resultado da conta é que tem tipo.',
        explanation: '7 / 2 dá 3.5; 7 // 2 dá 3 (divisão inteira); 3 > 2 dá True; e juntar textos dá "ab".',
      },
    ],
  },
];
