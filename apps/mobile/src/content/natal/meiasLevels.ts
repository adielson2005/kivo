import type { StockingLevel } from '@/domain/games/natal/meias';

/** Meias na Lareira: cada meia é uma variável; os doces são o valor. */
export const meiasLevels: StockingLevel[] = [
  {
    id: 'doces',
    title: 'Doces nas meias',
    xp: 20,
    concept: 'Variáveis',
    conceptId: 'variavel',
    story:
      'Cada meia pendurada na lareira é uma variável: tem um nome e guarda um número de doces. Leia o programa de cima para baixo e coloque em cada meia quantos doces ela tem no fim.',
    success: 'Uma variável guarda um valor até alguém trocar. O = não é "igual": é "guarde aqui".',
    programs: [
      {
        id: 'somar',
        lines: ['ana = 3', 'leo = 5', 'ana = ana + 2'],
        hint: 'Na última linha, a conta usa o valor que a Ana tinha antes.',
        explanation: 'A Ana começa com 3 e ganha 2: fica com 5. O Leo não muda: 5.',
      },
      {
        id: 'copia',
        lines: ['bia = 4', 'davi = bia', 'bia = 1'],
        hint: 'davi = bia copia o número 4. Mudar a Bia depois não muda o Davi.',
        explanation: 'O Davi recebeu uma cópia do 4. Quando a Bia vira 1, o Davi continua com 4.',
      },
      {
        id: 'multiplicar',
        lines: ['ana = 2', 'leo = ana * 3', 'ana = leo - 1', 'leo += 1'],
        hint: 'leo += 1 é o mesmo que leo = leo + 1.',
        explanation: 'Leo = 2 × 3 = 6. Ana = 6 − 1 = 5. Leo += 1 vira 7.',
      },
    ],
  },
  {
    id: 'troca',
    title: 'Troca de meias',
    xp: 25,
    concept: 'Variáveis',
    conceptId: 'variavel',
    story: 'Os duendes querem trocar os doces de duas meias. Parece fácil, mas a ordem das linhas pode fazer doce sumir.',
    success: 'Para trocar duas variáveis, guarde uma delas antes ou use a troca do Python: a, b = b, a.',
    programs: [
      {
        id: 'troca-python',
        lines: ['ana = 6', 'leo = 2', 'ana, leo = leo, ana'],
        hint: 'Na troca do Python, o lado direito é lido inteiro antes de guardar.',
        explanation: 'O Python lê (2, 6) primeiro e depois guarda: Ana fica com 2 e Leo com 6.',
      },
      {
        id: 'troca-errada',
        lines: ['ana = 6', 'leo = 2', 'ana = leo', 'leo = ana'],
        hint: 'Depois da terceira linha, quanto a Ana tem? É isso que o Leo copia.',
        explanation: 'A terceira linha apaga o 6 da Ana. Quando o Leo copia a Ana, já é 2: as duas meias ficam com 2.',
      },
      {
        id: 'meia-extra',
        lines: ['bia = 3', 'davi = 4', 'tmp = bia', 'bia = davi', 'davi = tmp'],
        hint: 'A meia tmp guarda os doces da Bia para eles não se perderem.',
        explanation: 'tmp guarda o 3. A Bia recebe o 4 do Davi e o Davi recebe o 3 guardado. A tmp continua com 3.',
      },
    ],
  },
  {
    id: 'contas',
    title: 'Contas de duende',
    xp: 30,
    concept: 'Variáveis',
    conceptId: 'variavel',
    story: 'Agora as contas são maiores. Lembre: a multiplicação vem antes da soma, e cada linha usa os valores daquele momento.',
    success: 'Programas de verdade são isso: variáveis mudando linha a linha. Quem acompanha os valores entende o programa.',
    programs: [
      {
        id: 'precedencia',
        lines: ['ana = 2 + 3 * 2', 'leo = ana - 4', 'bia = ana + leo * 2'],
        hint: '2 + 3 * 2 não é 10: a multiplicação vem primeiro.',
        explanation: 'Ana = 2 + 6 = 8. Leo = 8 − 4 = 4. Bia = 8 + 4 × 2 = 16.',
      },
      {
        id: 'pote',
        lines: ['doces = 10', 'ana = doces - 7', 'doces -= ana', 'leo = doces', 'doces = 0'],
        hint: 'doces -= ana tira da meia doces os doces que a Ana tem.',
        explanation: 'Ana = 3. Doces = 10 − 3 = 7. O Leo copia 7. Depois o pote zera.',
      },
      {
        id: 'dobrando',
        lines: ['ana = 1', 'ana *= 2', 'ana *= 2', 'ana += ana', 'leo = ana - 3'],
        hint: 'ana += ana soma a Ana com ela mesma: é dobrar de novo.',
        explanation: '1, 2, 4 e 8: a Ana dobra três vezes. O Leo fica com 8 − 3 = 5.',
      },
    ],
  },
];
