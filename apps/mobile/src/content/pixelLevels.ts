import type { PixelLevel } from '@/domain/games/pixels';

/** Pixel a Pixel: cada linha é um código de zeros e uns (1 pinta). */
export const pixelLevels: PixelLevel[] = [
  {
    id: 'formas',
    title: 'Primeiros pixels',
    xp: 20,
    concept: 'Imagens em pixels',
    conceptId: 'pixels',
    story: 'Toda imagem na tela é uma grade de quadradinhos, os pixels. Aqui, cada linha vem em código: 1 pinta o quadradinho, 0 deixa vazio. Pinte e confira.',
    success: 'Foi assim que as primeiras imagens de computador foram guardadas: linhas de zeros e uns. Hoje cada pixel guarda uma cor, mas a ideia é a mesma.',
    arts: [
      { id: 'mais', name: 'Sinal de mais', rows: ['010', '111', '010'], hint: 'A linha do meio é toda pintada.', explanation: 'As linhas 010, 111 e 010 formam uma cruz.' },
      { id: 'quadrado', name: 'Moldura', rows: ['1111', '1001', '1001', '1111'], hint: 'As bordas são todas 1; o meio é 0.', explanation: 'Um quadrado vazio: só as bordas pintadas.' },
      { id: 'escada', name: 'Escada', rows: ['1000', '1100', '1110', '1111'], hint: 'Cada linha tem um 1 a mais que a de cima.', explanation: 'A cada linha, um quadradinho a mais: uma escada.' },
    ],
  },
  {
    id: 'desenhos',
    title: 'Desenhos de verdade',
    xp: 25,
    concept: 'Imagens em pixels',
    conceptId: 'pixels',
    story: 'Grades maiores fazem desenhos de verdade. Pinte linha por linha, com calma, seguindo o código.',
    success: 'Com mais pixels, mais detalhes. Uma foto de celular tem milhões deles.',
    arts: [
      { id: 'coracao', name: 'Coração', rows: ['01010', '11111', '11111', '01110', '00100'], hint: 'Comece pela ponta de baixo: só o do meio.', explanation: 'Duas bolinhas em cima, a largura toda no meio e a ponta embaixo.' },
      { id: 'carinha', name: 'Carinha', rows: ['00000', '01010', '00000', '10001', '01110'], hint: 'Os olhos estão na segunda linha.', explanation: 'Dois olhos e um sorriso: cinco linhas de código fazem um rosto.' },
      { id: 'casa', name: 'Casinha', rows: ['00100', '01110', '11111', '10101', '11101'], hint: 'O telhado vai crescendo até a terceira linha.', explanation: 'Telhado em triângulo, janela e porta: 25 pixels contam a história.' },
    ],
  },
];
