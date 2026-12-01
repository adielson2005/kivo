import type { MysteryLevel, Suspect } from '@/domain/games/natal/biscoitos';

const pipoca: Suspect = { id: 'pipoca', name: 'Pipoca', kind: 'duende' };
const faisca: Suspect = { id: 'faisca', name: 'Faísca', kind: 'rena' };
const bolinha: Suspect = { id: 'bolinha', name: 'Bolinha', kind: 'gato' };
const floco: Suspect = { id: 'floco', name: 'Floco', kind: 'boneco' };

/** Quem Comeu os Biscoitos?: testar cada suspeito e contar as mentiras. */
export const biscoitosLevels: MysteryLevel[] = [
  {
    id: 'verdade-ou-mentira',
    title: 'Verdade ou mentira',
    xp: 20,
    concept: 'Lógica (verdadeiro e falso)',
    conceptId: 'logica-booleana',
    story:
      'Os biscoitos do Papai Noel sumiram! Cada suspeito disse uma frase e você sabe quantos estão mentindo. Teste cada suspeito: se fosse ele, quais frases seriam verdade?',
    success:
      'Cada frase é verdadeira ou falsa. Testar todas as possibilidades e ver qual fecha a conta é como um computador resolve problemas de lógica.',
    mysteries: [
      {
        id: 'todos-verdade',
        suspects: [pipoca, faisca, bolinha],
        statements: [
          { by: 'pipoca', claim: { not: 'pipoca' } },
          { by: 'faisca', claim: { not: 'bolinha' } },
          { by: 'bolinha', claim: { not: 'bolinha' } },
        ],
        liars: 0,
        hint: 'Se todos dizem a verdade, quem sobra depois de tirar quem não foi?',
        explanation: 'Não foi a Pipoca e não foi o Bolinha. Só sobra a Faísca.',
      },
      {
        id: 'um-mente',
        suspects: [pipoca, faisca, bolinha],
        statements: [
          { by: 'pipoca', claim: { is: 'faisca' } },
          { by: 'faisca', claim: { not: 'faisca' } },
          { by: 'bolinha', claim: { is: 'faisca' } },
        ],
        liars: 1,
        hint: 'Se fosse a Pipoca, quantas frases seriam mentira?',
        explanation: 'Se fosse a Faísca, só ela estaria mentindo: exatamente uma mentira. Com qualquer outro culpado, seriam duas.',
      },
      {
        id: 'quatro-suspeitos',
        suspects: [pipoca, faisca, bolinha, floco],
        statements: [
          { by: 'pipoca', claim: { is: 'floco' } },
          { by: 'faisca', claim: { not: 'floco' } },
          { by: 'bolinha', claim: { not: 'bolinha' } },
          { by: 'floco', claim: { is: 'pipoca' } },
        ],
        liars: 1,
        hint: 'A Pipoca e a Faísca dizem o contrário uma da outra: uma delas é a mentirosa. Então o que o Floco diz é verdade.',
        explanation:
          'Uma entre Pipoca e Faísca mente, então o Bolinha e o Floco falam a verdade: foi a Pipoca. Aí só a frase da Pipoca é falsa.',
      },
    ],
  },
  {
    id: 'so-um-verdade',
    title: 'Só um fala a verdade',
    xp: 25,
    concept: 'Lógica (verdadeiro e falso)',
    conceptId: 'logica-booleana',
    story: 'Agora quase todos mentem, e as frases usam "e" e "ou". Teste um suspeito de cada vez e conte com calma.',
    success: 'Frases com "e" só são verdade se as duas partes forem; com "ou", basta uma. É a mesma lógica dos if dos programas.',
    mysteries: [
      {
        id: 'contradicao',
        suspects: [pipoca, faisca, bolinha],
        statements: [
          { by: 'pipoca', claim: { is: 'bolinha' } },
          { by: 'faisca', claim: { not: 'bolinha' } },
          { by: 'bolinha', claim: { not: 'bolinha' } },
        ],
        liars: 2,
        hint: 'Pipoca e Faísca dizem o contrário: exatamente uma delas fala a verdade. Então o Bolinha mente.',
        explanation: 'Se só um fala a verdade e ele está entre a Pipoca e a Faísca, a frase do Bolinha é mentira: foi o Bolinha.',
      },
      {
        id: 'quatro-mentem',
        suspects: [pipoca, faisca, bolinha, floco],
        statements: [
          { by: 'pipoca', claim: { is: 'faisca' } },
          { by: 'faisca', claim: { is: 'floco' } },
          { by: 'bolinha', claim: { not: 'bolinha' } },
          { by: 'floco', claim: { not: 'faisca' } },
        ],
        liars: 3,
        hint: 'Teste o Bolinha: se fosse ele, quais frases ficariam verdadeiras?',
        explanation:
          'Se fosse o Bolinha, só a frase do Floco seria verdade e as outras três, mentira. Com outro culpado, sobram duas ou três verdades.',
      },
      {
        id: 'e-ou',
        suspects: [pipoca, faisca, bolinha, floco],
        statements: [
          { by: 'pipoca', claim: { or: [{ is: 'faisca' }, { is: 'floco' }] } },
          { by: 'faisca', claim: { not: 'faisca' } },
          {
            by: 'bolinha',
            claim: { and: [{ not: 'pipoca' }, { not: 'bolinha' }] },
          },
        ],
        liars: 0,
        hint: 'Todos dizem a verdade. Junte o que cada frase deixa de fora.',
        explanation:
          'Pela Pipoca, foi a Faísca ou o Floco. A Faísca não foi. Então foi o Floco, e a frase do Bolinha também fica verdadeira.',
      },
    ],
  },
];
