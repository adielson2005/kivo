import type { BeltLevel } from '@/domain/games/natal/esteira';

const chutes = [
  { id: 'treno', label: 'Trenó' },
  { id: 'oficina', label: 'Oficina' },
  { id: 'deposito', label: 'Depósito' },
  { id: 'laco', label: 'Laço extra' },
];

/** Esteira de Presentes: se / senão se / senão, na ordem. */
export const esteiraLevels: BeltLevel[] = [
  {
    id: 'se-senao',
    title: 'Se, senão',
    xp: 20,
    concept: 'Condições (se / senão)',
    conceptId: 'condicional',
    story:
      'Os presentes chegam pela esteira e cada um vai para uma saída. As regras são lidas de cima para baixo: o presente vai para a PRIMEIRA regra que vale para ele. Toque na saída certa de cada presente.',
    success: 'Um "se / senão se / senão" testa as condições em ordem e para na primeira verdadeira.',
    belts: [
      {
        id: 'peso',
        rules: [
          { when: { field: 'peso', op: '>', value: 5 }, to: 'deposito' },
          { when: null, to: 'treno' },
        ],
        chutes: chutes.slice(0, 3),
        gifts: [
          { id: 'g1', color: 'vermelho', size: 'M', weight: 3, fragile: false },
          { id: 'g2', color: 'verde', size: 'G', weight: 8, fragile: false },
          { id: 'g3', color: 'azul', size: 'P', weight: 5, fragile: false },
          { id: 'g4', color: 'dourado', size: 'G', weight: 6, fragile: true },
        ],
        hint: '"Maior que 5" não inclui o 5.',
        explanation: 'Só os presentes com mais de 5 kg vão para o depósito. O de 5 kg exatos vai para o trenó.',
      },
      {
        id: 'cores',
        rules: [
          { when: { field: 'cor', op: '==', value: 'vermelho' }, to: 'treno' },
          { when: { field: 'cor', op: '==', value: 'verde' }, to: 'oficina' },
          { when: null, to: 'deposito' },
        ],
        chutes: chutes.slice(0, 3),
        gifts: [
          { id: 'g1', color: 'vermelho', size: 'P', weight: 2, fragile: false },
          { id: 'g2', color: 'azul', size: 'M', weight: 4, fragile: false },
          { id: 'g3', color: 'verde', size: 'G', weight: 7, fragile: true },
          { id: 'g4', color: 'dourado', size: 'P', weight: 1, fragile: false },
        ],
        hint: 'O senão pega tudo o que não é vermelho nem verde.',
        explanation: 'Vermelho vai para o trenó, verde para a oficina e o resto (azul, dourado) para o depósito.',
      },
      {
        id: 'ordem',
        rules: [
          { when: { field: 'fragil', op: '==', value: true }, to: 'laco' },
          { when: { field: 'tamanho', op: '==', value: 'G' }, to: 'deposito' },
          { when: null, to: 'treno' },
        ],
        chutes: [chutes[0], chutes[2], chutes[3]],
        gifts: [
          { id: 'g1', color: 'azul', size: 'G', weight: 9, fragile: true },
          {
            id: 'g2',
            color: 'vermelho',
            size: 'G',
            weight: 10,
            fragile: false,
          },
          { id: 'g3', color: 'dourado', size: 'P', weight: 1, fragile: true },
          { id: 'g4', color: 'verde', size: 'M', weight: 3, fragile: false },
        ],
        hint: 'Um presente grande e frágil cumpre duas regras. Qual delas vem primeiro?',
        explanation: 'Frágil é testado primeiro: o grande e frágil ganha laço extra, nem chega a testar o tamanho.',
      },
    ],
  },
  {
    id: 'e-ou',
    title: 'E, ou',
    xp: 25,
    concept: 'Condições (se / senão)',
    conceptId: 'condicional',
    story:
      'As regras ficaram mais espertas: "e" pede as duas coisas, "ou" pede pelo menos uma. Leia com calma antes de mandar cada presente.',
    success: 'Com "e", "ou" e a ordem certa, poucas linhas de código decidem para onde vai cada coisa.',
    belts: [
      {
        id: 'e-ou-misturado',
        rules: [
          {
            when: {
              all: [
                { field: 'cor', op: '==', value: 'vermelho' },
                { field: 'peso', op: '<=', value: 4 },
              ],
            },
            to: 'treno',
          },
          {
            when: {
              any: [
                { field: 'tamanho', op: '==', value: 'G' },
                { field: 'fragil', op: '==', value: true },
              ],
            },
            to: 'oficina',
          },
          { when: null, to: 'deposito' },
        ],
        chutes: chutes.slice(0, 3),
        gifts: [
          { id: 'g1', color: 'vermelho', size: 'P', weight: 3, fragile: true },
          { id: 'g2', color: 'vermelho', size: 'G', weight: 9, fragile: false },
          { id: 'g3', color: 'azul', size: 'M', weight: 2, fragile: true },
          { id: 'g4', color: 'verde', size: 'M', weight: 5, fragile: false },
          { id: 'g5', color: 'dourado', size: 'P', weight: 4, fragile: false },
        ],
        hint: 'O vermelho grande pesa 9: ele não passa na primeira regra. E na segunda?',
        explanation: 'Vermelho e leve vai para o trenó. Grande ou frágil vai para a oficina. O resto vai para o depósito.',
      },
      {
        id: 'pesados-primeiro',
        rules: [
          { when: { field: 'peso', op: '>=', value: 10 }, to: 'deposito' },
          {
            when: {
              all: [
                { field: 'peso', op: '>=', value: 5 },
                { field: 'cor', op: '!=', value: 'dourado' },
              ],
            },
            to: 'oficina',
          },
          { when: null, to: 'treno' },
        ],
        chutes: chutes.slice(0, 3),
        gifts: [
          { id: 'g1', color: 'verde', size: 'G', weight: 12, fragile: false },
          { id: 'g2', color: 'dourado', size: 'M', weight: 7, fragile: false },
          { id: 'g3', color: 'azul', size: 'M', weight: 5, fragile: true },
          { id: 'g4', color: 'vermelho', size: 'P', weight: 1, fragile: false },
          { id: 'g5', color: 'dourado', size: 'G', weight: 10, fragile: false },
        ],
        hint: '!= quer dizer "diferente de". Um dourado de 7 kg não passa na segunda regra.',
        explanation: 'De 10 kg para cima vai para o depósito (até o dourado). De 5 a 9 kg e não dourado, oficina. O resto, trenó.',
      },
    ],
  },
];
