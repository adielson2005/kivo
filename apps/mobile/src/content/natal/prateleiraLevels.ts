import type { ShelfLevel } from '@/domain/games/natal/prateleira';

/** Prateleira de Brinquedos: listas em Python, posições a partir do 0. */
export const prateleiraLevels: ShelfLevel[] = [
  {
    id: 'colocar-tirar',
    title: 'Colocar e tirar',
    xp: 20,
    concept: 'Listas',
    conceptId: 'lista',
    story:
      'A prateleira da oficina é uma lista: cada brinquedo tem uma posição, começando do 0. Leia o programa e arrume a prateleira do jeito que ela fica no fim, tocando nos brinquedos da caixa em ordem.',
    success: 'append põe no fim, pop() tira o último e lista[0] é a primeira posição.',
    programs: [
      {
        id: 'append',
        lines: ['brinquedos = ["urso", "bola"]', 'brinquedos.append("trem")'],
        box: ['urso', 'bola', 'trem', 'pipa'],
        hint: 'append coloca o brinquedo no fim da lista.',
        explanation: 'A lista começa com urso e bola; o append põe o trem no fim: urso, bola, trem.',
      },
      {
        id: 'pop',
        lines: ['brinquedos = ["urso", "bola", "trem"]', 'brinquedos.pop()', 'brinquedos.append("pipa")'],
        box: ['urso', 'bola', 'trem', 'pipa', 'livro'],
        hint: 'pop() sem número tira o último.',
        explanation: 'O pop() tira o trem; depois a pipa entra no fim: urso, bola, pipa.',
      },
      {
        id: 'trocar',
        lines: ['brinquedos = ["robo", "livro"]', 'brinquedos[0] = "boneca"', 'brinquedos.append("robo")'],
        box: ['robo', 'livro', 'boneca', 'piao'],
        hint: 'A posição 0 é a primeira. Trocar o que está lá não muda o resto.',
        explanation: 'A boneca entra no lugar do robô (posição 0). Depois o robô volta no fim: boneca, livro, robô.',
      },
    ],
  },
  {
    id: 'posicoes',
    title: 'Posições',
    xp: 25,
    concept: 'Listas',
    conceptId: 'lista',
    story: 'Agora com insert, remove e posições negativas. Acompanhe a lista linha por linha: cada mudança empurra os outros brinquedos.',
    success: 'insert empurra os da frente, remove tira pelo nome e lista[-1] é o último.',
    programs: [
      {
        id: 'insert',
        lines: ['saco = ["bola", "pipa", "trem"]', 'saco.insert(1, "urso")', 'saco.pop(0)'],
        box: ['bola', 'pipa', 'trem', 'urso', 'livro'],
        hint: 'insert(1, …) põe o urso na posição 1 e empurra os outros. Depois, pop(0) tira o primeiro.',
        explanation: 'Depois do insert: bola, urso, pipa, trem. O pop(0) tira a bola: urso, pipa, trem.',
      },
      {
        id: 'negativo',
        lines: ['saco = ["piao", "livro", "bola", "tambor"]', 'saco.remove("bola")', 'saco[-1] = "carrinho"', 'saco.insert(0, "boneca")'],
        box: ['piao', 'livro', 'bola', 'tambor', 'carrinho', 'boneca'],
        hint: 'saco[-1] é o último da lista naquele momento.',
        explanation: 'Sem a bola: pião, livro, tambor. O último vira carrinho. A boneca entra na frente: boneca, pião, livro, carrinho.',
      },
      {
        id: 'reverse',
        lines: ['fila = ["trem", "robo", "pipa"]', 'fila.reverse()', 'fila.pop(1)', 'fila.insert(1, "urso")'],
        box: ['trem', 'robo', 'pipa', 'urso'],
        hint: 'reverse() vira a lista de trás para frente. Os números das posições mudam junto.',
        explanation: 'Invertida: pipa, robô, trem. pop(1) tira o robô. O urso entra na posição 1: pipa, urso, trem.',
      },
    ],
  },
];
