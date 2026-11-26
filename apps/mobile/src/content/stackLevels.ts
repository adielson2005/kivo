import type { StackLevel } from '@/domain/games/stack';

/** Pilha e Fila: "A" põe o item A, "-" tira um item. */
export const stackLevels: StackLevel[] = [
  {
    id: 'pilha',
    title: 'Pilha de pratos',
    xp: 20,
    concept: 'Pilhas e filas',
    conceptId: 'estruturas',
    story: 'Numa pilha de pratos, você sempre tira o de cima: o último que entrou é o primeiro que sai. Siga as operações e toque nos itens na ordem em que saem.',
    success: 'Pilha: o último a entrar é o primeiro a sair. É assim que funciona o desfazer dos editores e o voltar do navegador.',
    puzzles: [
      { id: 'tres', mode: 'pilha', ops: ['A', 'B', 'C', '-', '-', '-'], hint: 'O C foi o último a entrar.', explanation: 'Entraram A, B e C. Saem do topo: C, depois B, depois A.' },
      { id: 'meio', mode: 'pilha', ops: ['A', 'B', '-', 'C', '-', '-'], hint: 'Tire na hora certa: depois do B, sai um item.', explanation: 'Sai o B (topo), entra o C, sai o C e por fim o A.' },
      { id: 'desfazer', mode: 'pilha', ops: ['1', '2', '3', '-', '4', '-', '-'], hint: 'Pense no botão desfazer: ele volta a última ação.', explanation: 'Saem 3, depois 4 (que entrou por último) e então 2.' },
    ],
  },
  {
    id: 'fila',
    title: 'Fila do lanche',
    xp: 25,
    concept: 'Pilhas e filas',
    conceptId: 'estruturas',
    story: 'Na fila, quem chega primeiro é atendido primeiro. Agora é fila: toque nos itens na ordem em que saem.',
    success: 'Fila: o primeiro a entrar é o primeiro a sair. Impressoras, mensagens e pedidos de servidor esperam assim.',
    puzzles: [
      { id: 'tres', mode: 'fila', ops: ['A', 'B', 'C', '-', '-', '-'], hint: 'Quem chegou primeiro?', explanation: 'Na fila, sai na mesma ordem em que entrou: A, B, C.' },
      { id: 'meio', mode: 'fila', ops: ['A', 'B', '-', 'C', '-', '-'], hint: 'O A está na frente da fila.', explanation: 'Sai o A, entra o C no fim, sai o B e depois o C.' },
      { id: 'impressora', mode: 'fila', ops: ['1', '2', '-', '3', '4', '-', '-'], hint: 'A impressora imprime na ordem de chegada.', explanation: 'Saem 1, 2 e 3. O 4 ainda espera a vez.' },
    ],
  },
];
