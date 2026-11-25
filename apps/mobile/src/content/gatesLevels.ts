import type { GateExpr, GatesLevel } from '@/domain/games/gates';

const and = (a: GateExpr, b: GateExpr): GateExpr => ({ op: 'AND', args: [a, b] });
const or = (a: GateExpr, b: GateExpr): GateExpr => ({ op: 'OR', args: [a, b] });
const xor = (a: GateExpr, b: GateExpr): GateExpr => ({ op: 'XOR', args: [a, b] });
const not = (a: GateExpr): GateExpr => ({ op: 'NOT', args: [a] });

/** Portas Lógicas: o que liga a lâmpada é a expressão; a pessoa acerta os interruptores. */
export const gatesLevels: GatesLevel[] = [
  {
    id: 'e-ou',
    title: 'E e OU',
    xp: 20,
    concept: 'Lógica booleana',
    conceptId: 'logica-booleana',
    story:
      'Todo computador decide com duas respostas: 1 (verdadeiro) ou 0 (falso). As portas E e OU juntam duas respostas numa só. Ligue os interruptores certos para acender a lâmpada.',
    success: 'É com E e OU que um programa diz "se tiver idade E ingresso" ou "se for sábado OU domingo".',
    puzzles: [
      {
        id: 'e',
        inputs: ['A', 'B'],
        expr: and('A', 'B'),
        want: true,
        hint: 'Com E, as duas entradas precisam estar ligadas ao mesmo tempo.',
        explanation: 'E só dá 1 quando as duas entradas são 1, como um cofre que pede duas chaves.',
      },
      {
        id: 'ou',
        inputs: ['A', 'B'],
        expr: or('A', 'B'),
        want: true,
        hint: 'Com OU, basta uma entrada ligada.',
        explanation: 'OU dá 1 quando pelo menos uma entrada é 1. Ligar as duas também acende.',
      },
      {
        id: 'tres',
        inputs: ['A', 'B', 'C'],
        expr: or(and('A', 'B'), 'C'),
        want: true,
        hint: 'O OU acende se a parte (A E B) der 1 ou se C der 1. Qual é o caminho mais curto?',
        explanation: 'Ligar só o C já basta: o OU precisa de um lado verdadeiro. A E B ligados também funcionaria.',
      },
    ],
  },
  {
    id: 'nao',
    title: 'O NÃO inverte',
    xp: 20,
    concept: 'Negação',
    conceptId: 'logica-booleana',
    story: 'A porta NÃO troca a resposta: o que era 1 vira 0, e o que era 0 vira 1. Às vezes o desafio é apagar a lâmpada.',
    success: 'NÃO é o "not" do Python e o "!" de muitas linguagens: "se NÃO estiver chovendo, saia".',
    puzzles: [
      {
        id: 'apagar',
        inputs: ['A'],
        expr: not('A'),
        want: false,
        hint: 'Com tudo desligado, NÃO A dá 1. O que acontece se A for 1?',
        explanation: 'Com A ligado, NÃO A dá 0 e a lâmpada apaga.',
      },
      {
        id: 'e-nao',
        inputs: ['A', 'B'],
        expr: and('A', not('B')),
        want: true,
        hint: 'O E precisa dos dois lados em 1: A ligado e NÃO B também em 1.',
        explanation: 'A = 1 e B = 0: NÃO B vira 1, e 1 E 1 dá 1.',
      },
      {
        id: 'nem',
        inputs: ['A', 'B'],
        expr: not(or('A', 'B')),
        want: false,
        hint: 'Primeiro resolva o que está nos parênteses. O NÃO vem por último.',
        explanation: 'Basta ligar uma entrada: A OU B vira 1, e o NÃO transforma em 0.',
      },
    ],
  },
  {
    id: 'xor',
    title: 'Um ou outro',
    xp: 25,
    concept: 'Porta XOR',
    conceptId: 'logica-booleana',
    story:
      'XOR é o "ou exclusivo": acende quando as entradas são diferentes. Parece um detalhe, mas é com ele que o processador soma números.',
    success: 'XOR aparece na soma de bits, na criptografia e na checagem de erros em dados.',
    puzzles: [
      {
        id: 'diferentes',
        inputs: ['A', 'B'],
        expr: xor('A', 'B'),
        want: true,
        hint: 'Com XOR, ligar os dois não serve: só um deles.',
        explanation: 'XOR dá 1 quando as entradas são diferentes. É a conta 1 + 0 = 1 em binário.',
      },
      {
        id: 'paridade',
        inputs: ['A', 'B', 'C'],
        expr: xor(xor('A', 'B'), 'C'),
        want: true,
        hint: 'Conte quantas entradas estão ligadas. Uma corrente de XOR acende quando essa conta é ímpar.',
        explanation: 'Com 1 ou 3 entradas ligadas a saída dá 1. Isso se chama paridade e ajuda a detectar dados corrompidos.',
      },
      {
        id: 'misto',
        inputs: ['A', 'B', 'C'],
        expr: and(or('A', 'B'), not('C')),
        want: true,
        hint: 'O E pede as duas partes em 1: pelo menos um de A e B ligado, e C desligado.',
        explanation: 'A ou B ligado deixa a primeira parte em 1; C desligado deixa NÃO C em 1.',
      },
    ],
  },
  {
    id: 'alarme',
    title: 'O alarme da casa',
    xp: 30,
    concept: 'Condições compostas',
    conceptId: 'logica-booleana',
    story:
      'O alarme só toca se estiver ligado (L) e alguém abrir a porta (P) ou a janela (J). Teste o circuito como faria um técnico.',
    success: 'Você montou a regra de um alarme de verdade. Em Python ela seria: if L and (P or J).',
    puzzles: [
      {
        id: 'porta',
        inputs: ['L', 'P'],
        expr: and('L', 'P'),
        want: true,
        hint: 'O alarme precisa estar ligado E a porta aberta.',
        explanation: 'L = 1 e P = 1: alarme ligado e porta aberta, a sirene toca.',
      },
      {
        id: 'janela',
        inputs: ['L', 'P', 'J'],
        expr: and('L', or('P', 'J')),
        want: true,
        hint: 'L precisa estar ligado. Do outro lado do E, basta a porta ou a janela.',
        explanation: 'Com L ligado, abrir a janela já dispara: a porta pode continuar fechada.',
      },
      {
        id: 'seletor',
        inputs: ['A', 'B', 'C'],
        expr: or(and('A', not('B')), and('B', 'C')),
        want: true,
        hint: 'Escolha um dos dois lados do OU e faça só ele dar 1.',
        explanation: 'Funciona A = 1 com B = 0, ou B = 1 com C = 1. Circuitos assim escolhem um caminho entre dois, como um if/else.',
      },
    ],
  },
];
