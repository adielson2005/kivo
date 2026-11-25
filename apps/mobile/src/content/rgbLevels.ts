import type { RgbLevel } from '@/domain/games/rgb';

/** Mistura de Cores: canais RGB com poucas intensidades; na última fase, só o código hexadecimal. */
export const rgbLevels: RgbLevel[] = [
  {
    id: 'primarias',
    title: 'Liga e desliga',
    xp: 20,
    concept: 'Cores RGB',
    conceptId: 'cores',
    story: 'Cada ponto da tela tem três luzinhas: vermelha, verde e azul. Aqui cada uma só liga (255) ou desliga (0). Misture para formar a cor pedida.',
    success: 'Luz se soma: vermelho com verde dá amarelo, e as três juntas dão branco. Tinta é o contrário.',
    values: [0, 255],
    targets: [
      { id: 'vermelho', name: 'Vermelho', rgb: [255, 0, 0], explanation: 'Só a luz vermelha acesa.' },
      { id: 'amarelo', name: 'Amarelo', rgb: [255, 255, 0], explanation: 'Vermelho + verde = amarelo. Na tela, amarelo é luz vermelha e verde juntas.' },
      { id: 'ciano', name: 'Ciano', rgb: [0, 255, 255], explanation: 'Verde + azul = ciano, um azul-piscina.' },
      { id: 'branco', name: 'Branco', rgb: [255, 255, 255], explanation: 'As três luzes no máximo formam o branco. Todas apagadas, o preto.' },
    ],
  },
  {
    id: 'meia-luz',
    title: 'Meia luz',
    xp: 25,
    concept: 'Intensidade',
    conceptId: 'cores',
    story: 'Agora cada luz também pode ficar pela metade (128). Com três níveis por canal já dá para formar 27 cores.',
    success: 'Com 256 níveis por canal, a tela forma mais de 16 milhões de cores: 256 × 256 × 256.',
    values: [0, 128, 255],
    targets: [
      { id: 'laranja', name: 'Laranja', rgb: [255, 128, 0], explanation: 'Vermelho cheio com meio verde: laranja.' },
      { id: 'roxo', name: 'Roxo', rgb: [128, 0, 255], explanation: 'Azul cheio com meio vermelho puxa para o roxo.' },
      { id: 'cinza', name: 'Cinza', rgb: [128, 128, 128], explanation: 'Os três canais iguais dão sempre um cinza: só muda o quanto é claro.' },
      { id: 'verde-escuro', name: 'Verde-escuro', rgb: [0, 128, 0], explanation: 'Verde pela metade e o resto apagado: um verde mais escuro.' },
    ],
  },
  {
    id: 'hexadecimal',
    title: 'Lendo o código',
    xp: 30,
    concept: 'Cores em hexadecimal',
    conceptId: 'cores',
    story: 'Quem faz sites escreve cores assim: #FF8000. São três pares, vermelho, verde e azul, em hexadecimal: 00 é apagado, 80 é a metade e FF é o máximo.',
    success: 'Agora #RRGGBB não é mais mistério: dois dígitos para cada luz, de 00 a FF (255).',
    values: [0, 128, 255],
    targets: [
      { id: 'ceu', name: 'Azul-céu', rgb: [0, 128, 255], hexOnly: true, explanation: '00 de vermelho, 80 de verde, FF de azul.' },
      { id: 'vinho', name: 'Roxo-escuro', rgb: [128, 0, 128], hexOnly: true, explanation: 'Vermelho e azul pela metade, verde apagado.' },
      { id: 'amarelo-claro', name: 'Amarelo-claro', rgb: [255, 255, 128], hexOnly: true, explanation: 'Vermelho e verde no máximo formam amarelo; um pouco de azul clareia.' },
    ],
  },
];
