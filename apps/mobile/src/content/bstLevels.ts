import type { BstLevel } from '@/domain/games/bst';

/** Árvore de Busca: `tree` monta a árvore (inserida nessa ordem); a pessoa insere `insert`. */
export const bstLevels: BstLevel[] = [
  {
    id: 'raiz',
    title: 'Esquerda ou direita',
    xp: 20,
    concept: 'Árvores de busca',
    conceptId: 'arvores',
    story: 'Numa árvore de busca, quem é menor vai para a esquerda e quem é maior vai para a direita. Leve cada número novo até a vaga certa, nó por nó.',
    success: 'A cada passo, metade da árvore fica de fora. Por isso achar um número numa árvore de busca é tão rápido.',
    rounds: [
      { id: 'um', tree: [50], insert: [30], hint: 'Compare com 50: 30 é menor.', explanation: '30 é menor que 50: vai para a esquerda da raiz.' },
      { id: 'dois', tree: [50, 30, 70], insert: [60], hint: 'Primeiro compare com 50, depois com quem estiver no caminho.', explanation: '60 é maior que 50 (direita) e menor que 70 (esquerda do 70).' },
      { id: 'tres', tree: [40, 20, 60], insert: [10, 50], hint: 'Um número de cada vez, sempre começando pela raiz.', explanation: '10 vai à esquerda do 20; 50 vai à esquerda do 60.' },
    ],
  },
  {
    id: 'funda',
    title: 'Árvore mais funda',
    xp: 25,
    concept: 'Árvores de busca',
    conceptId: 'arvores',
    story: 'Árvores maiores, caminhos mais longos. A regra é a mesma em todo nó: menor à esquerda, maior à direita.',
    success: 'Com mil números bem distribuídos, bastam uns dez passos para achar qualquer um. Bancos de dados usam árvores assim.',
    rounds: [
      { id: 'quatro', tree: [50, 25, 75, 10, 30], insert: [27], hint: '27 é menor que 50 e maior que 25.', explanation: '50 → esquerda, 25 → direita, 30 → esquerda. O 27 fica à esquerda do 30.' },
      { id: 'cinco', tree: [60, 30, 90, 80, 95], insert: [85, 20], hint: 'O 85 passa pelo 90 e pelo 80.', explanation: '85: direita do 60, esquerda do 90, direita do 80. 20: esquerda do 60 e esquerda do 30.' },
      { id: 'seis', tree: [45, 15, 70, 5, 30, 60, 90], insert: [65, 35], hint: 'Cada número percorre três nós antes da vaga.', explanation: '65: 45 → 70 → 60 → direita. 35: 45 → 15 → 30 → direita.' },
    ],
  },
];
