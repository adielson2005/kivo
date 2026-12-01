import type { ListLevel, ListTable } from '@/domain/games/natal/lista';

const criancas: ListTable = {
  name: 'criancas',
  columns: [
    { id: 'nome', label: 'nome', kind: 'text' },
    { id: 'cidade', label: 'cidade', kind: 'text' },
    { id: 'idade', label: 'idade', kind: 'number' },
    { id: 'comportou', label: 'comportou', kind: 'text' },
    { id: 'pedido', label: 'pedido', kind: 'text' },
  ],
  rows: [
    {
      id: 'ana',
      cells: {
        nome: 'Ana',
        cidade: 'Recife',
        idade: 7,
        comportou: 'sim',
        pedido: 'bicicleta',
      },
    },
    {
      id: 'bruno',
      cells: {
        nome: 'Bruno',
        cidade: 'Manaus',
        idade: 10,
        comportou: 'sim',
        pedido: 'livro',
      },
    },
    {
      id: 'caio',
      cells: {
        nome: 'Caio',
        cidade: 'Recife',
        idade: 5,
        comportou: 'não',
        pedido: 'bola',
      },
    },
    {
      id: 'duda',
      cells: {
        nome: 'Duda',
        cidade: 'Curitiba',
        idade: 9,
        comportou: 'sim',
        pedido: 'bola',
      },
    },
    {
      id: 'enzo',
      cells: {
        nome: 'Enzo',
        cidade: 'Manaus',
        idade: 6,
        comportou: 'sim',
        pedido: 'boneca',
      },
    },
    {
      id: 'flor',
      cells: {
        nome: 'Flor',
        cidade: 'Curitiba',
        idade: 12,
        comportou: 'não',
        pedido: 'livro',
      },
    },
    {
      id: 'gabi',
      cells: {
        nome: 'Gabi',
        cidade: 'Recife',
        idade: 11,
        comportou: 'sim',
        pedido: 'patins',
      },
    },
    {
      id: 'heitor',
      cells: {
        nome: 'Heitor',
        cidade: 'Manaus',
        idade: 8,
        comportou: 'não',
        pedido: 'bicicleta',
      },
    },
  ],
};

/** Lista do Bom Velhinho: escrever o filtro que devolve as linhas marcadas. */
export const listaLevels: ListLevel[] = [
  {
    id: 'um-filtro',
    title: 'Um filtro só',
    xp: 20,
    concept: 'Consultas em tabelas (SQL)',
    conceptId: 'consulta',
    story:
      'A lista do Papai Noel virou uma tabela de banco de dados. Os duendes marcaram algumas crianças com uma estrela. Monte o WHERE que devolve exatamente as crianças marcadas, nem uma a mais, nem uma a menos.',
    success: 'O WHERE é o filtro da consulta: só as linhas em que a condição é verdadeira entram no resultado.',
    table: criancas,
    queries: [
      {
        id: 'recife',
        ask: 'O trenó começa por uma cidade. Quem mora nela?',
        target: ['ana', 'caio', 'gabi'],
        maxConds: 1,
        hint: 'O que as três crianças marcadas têm em comum? Olhe coluna por coluna.',
        explanation: "WHERE cidade = 'Recife' devolve Ana, Caio e Gabi.",
      },
      {
        id: 'pequenos',
        ask: 'Os presentes dos menores saem primeiro.',
        target: ['ana', 'caio', 'enzo'],
        maxConds: 1,
        hint: 'Compare as idades das marcadas com as das outras. Use < ou <=.',
        explanation: 'WHERE idade < 8 (ou idade <= 7) devolve Ana (7), Caio (5) e Enzo (6). O Heitor tem 8 e fica de fora.',
      },
      {
        id: 'cartinha',
        ask: 'Quem vai receber uma cartinha de incentivo para o ano que vem?',
        target: ['caio', 'flor', 'heitor'],
        maxConds: 1,
        hint: 'Não é a cidade nem a idade. Que outra coluna separa esses três?',
        explanation: "WHERE comportou = 'não' devolve Caio, Flor e Heitor.",
      },
    ],
  },
  {
    id: 'e-ou',
    title: 'Juntando condições',
    xp: 25,
    concept: 'Consultas em tabelas (SQL)',
    conceptId: 'consulta',
    story: 'Agora uma condição só não basta. Junte duas: com AND, a linha precisa cumprir as duas; com OR, basta cumprir uma.',
    success: 'AND estreita o resultado; OR alarga. Escolher entre os dois é metade de uma boa consulta.',
    table: criancas,
    queries: [
      {
        id: 'manaus-bons',
        ask: 'Entregas de Manaus, só para quem se comportou.',
        target: ['bruno', 'enzo'],
        maxConds: 2,
        hint: 'Duas coisas precisam ser verdade ao mesmo tempo: a cidade e o comportamento.',
        explanation: "WHERE cidade = 'Manaus' AND comportou = 'sim' devolve Bruno e Enzo. O Heitor é de Manaus, mas não se comportou.",
      },
      {
        id: 'bolas-bikes',
        ask: 'A oficina de rodas e a de bolas trabalham juntas hoje.',
        target: ['ana', 'caio', 'duda', 'heitor'],
        maxConds: 2,
        hint: 'Um pedido OU outro. AND aqui não devolveria ninguém: ninguém pediu as duas coisas.',
        explanation: "WHERE pedido = 'bola' OR pedido = 'bicicleta' devolve Ana, Caio, Duda e Heitor.",
      },
      {
        id: 'maiores-bons',
        ask: 'Os maiores que se comportaram ajudam a embrulhar.',
        target: ['bruno', 'gabi'],
        maxConds: 2,
        hint: 'A Flor tem 12, mas não está marcada. O que falta no filtro para tirar ela?',
        explanation: "WHERE idade >= 10 AND comportou = 'sim' devolve Bruno (10) e Gabi (11). A Flor (12) não se comportou.",
      },
    ],
  },
];
