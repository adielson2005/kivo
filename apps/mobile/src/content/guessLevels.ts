import type { GuessLevel } from '@/domain/games/guess';

/** Adivinhe o Número: o número escondido é fixo em cada rodada; o limite é o da busca binária. */
export const guessLevels: GuessLevel[] = [
  {
    id: 'dez',
    title: 'De 1 a 10',
    xp: 15,
    concept: 'Busca binária',
    conceptId: 'busca-binaria',
    story: 'Pensei num número de 1 a 10. A cada chute eu digo se o meu é maior ou menor. Dá para achar em até 4 chutes.',
    success: 'Cada resposta "maior" ou "menor" joga fora uma parte dos números. Quanto maior a parte descartada, mais rápido.',
    rounds: [
      { id: 'sete', min: 1, max: 10, secret: 7, maxTries: 4, explanation: 'Chutando 5 primeiro, sobram só 6 a 10. Depois 8, e sobra 6 ou 7.' },
      { id: 'tres', min: 1, max: 10, secret: 3, maxTries: 4, explanation: 'Começar pelo 5 divide os números em duas metades quase iguais.' },
    ],
  },
  {
    id: 'cem',
    title: 'De 1 a 100',
    xp: 25,
    concept: 'Dividir pela metade',
    conceptId: 'busca-binaria',
    story: 'Agora são 100 números. Chutar 1, 2, 3... levaria até 100 tentativas. Chutando sempre no meio, bastam 7.',
    success: 'Com 7 chutes no meio você acha qualquer número de 1 a 100: 100, 50, 25, 13, 7, 4, 2, 1.',
    rounds: [
      { id: 'sessenta', min: 1, max: 100, secret: 64, maxTries: 7, explanation: '50 é menor, 75 é maior, 62 é menor, 68 é maior... cada chute corta a faixa pela metade.' },
      { id: 'vinte', min: 1, max: 100, secret: 23, maxTries: 7, explanation: 'Chutar no meio da faixa que sobrou, não no meio de 1 a 100, é o segredo.' },
    ],
  },
  {
    id: 'mil',
    title: 'De 1 a 1000',
    xp: 30,
    concept: 'Busca binária',
    conceptId: 'busca-binaria',
    story: 'Mil números, e você tem 10 chutes. Parece impossível, mas é exatamente assim que um computador procura num dicionário ou numa lista em ordem.',
    success: 'Dobrar a lista só custa um chute a mais: um milhão de números se resolve em 20. Isso é a busca binária.',
    rounds: [
      { id: 'setecentos', min: 1, max: 1000, secret: 777, maxTries: 10, explanation: '500, 750, 875, 812, 781... cada resposta descarta metade do que sobrou.' },
      { id: 'pi', min: 1, max: 1000, secret: 314, maxTries: 10, explanation: 'Mesmo sem sorte, 10 chutes no meio bastam para 1.000 números.' },
    ],
  },
];
