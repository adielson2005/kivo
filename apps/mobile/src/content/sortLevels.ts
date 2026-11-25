import type { SortLevel } from '@/domain/games/sort';

/** Ordene a Fila: trocas só entre vizinhos (bubble sort). O mínimo de trocas sai das fases. */
export const sortLevels: SortLevel[] = [
  {
    id: 'tres',
    title: 'Três na fila',
    xp: 15,
    concept: 'Ordenação',
    conceptId: 'ordenacao',
    story: 'A fila precisa ir do menor para o maior. Você só pode trocar dois vizinhos de lugar por vez, como um computador simples faria.',
    success: 'Toda troca de vizinhos conserta um par fora de ordem. Por isso o mínimo de trocas é o número de pares invertidos.',
    rounds: [
      { id: 'a', values: [3, 1, 2], explanation: 'O 3 precisava descer duas casas: duas trocas.' },
      { id: 'b', values: [2, 3, 1], explanation: 'O 1 subiu duas casas, passando pelo 3 e pelo 2.' },
      { id: 'c', values: [3, 2, 1], explanation: 'Fila de trás para a frente: todos os 3 pares estavam invertidos.' },
    ],
  },
  {
    id: 'cinco',
    title: 'Cinco na fila',
    xp: 25,
    concept: 'Bubble sort',
    conceptId: 'ordenacao',
    story: 'Com mais números, ajuda ter um método: leve o maior até o fim, depois o segundo maior, e assim por diante.',
    success: 'Levar o maior para o fim, uma troca de cada vez, é o bubble sort: o maior "sobe" como uma bolha.',
    rounds: [
      { id: 'a', values: [4, 1, 5, 2, 3], explanation: 'Cinco pares estavam invertidos: 4 com 1, 2 e 3; 5 com 2 e 3.' },
      { id: 'b', values: [2, 5, 1, 4, 3], explanation: 'Levar o 5 para o fim primeiro deixa o resto mais fácil.' },
      { id: 'c', values: [5, 4, 3, 2, 1], explanation: 'O pior caso: 10 trocas para 5 números. Com 100 números seriam 4.950.' },
    ],
  },
  {
    id: 'sete',
    title: 'A fila grande',
    xp: 30,
    concept: 'Custo de ordenar',
    conceptId: 'ordenacao',
    story: 'Sete números e uma pergunta: quantas trocas um método simples gasta? Organize com calma, sem trocas à toa.',
    success: 'Trocar vizinhos fica lento em listas grandes. Por isso existem métodos mais espertos, como o merge sort e o quick sort.',
    rounds: [
      { id: 'a', values: [7, 3, 5, 1, 6, 2, 4], explanation: 'Cada troca além do mínimo desfez algo que já estava certo.' },
      { id: 'b', values: [10, 40, 20, 70, 30, 60, 50], explanation: 'Quase em ordem: poucas trocas resolvem. Listas quase ordenadas são o melhor caso do bubble sort.' },
    ],
  },
];
