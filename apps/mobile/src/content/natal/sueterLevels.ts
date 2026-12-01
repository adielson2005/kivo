import type { SweaterLevel } from '@/domain/games/natal/sueter';

/** Suéter Pixelado: cada linha vem compactada ("3B 2V" = 3 brancos e 2 vermelhos). */
export const sueterLevels: SweaterLevel[] = [
  {
    id: 'primeiros-pontos',
    title: 'Primeiros pontos',
    xp: 20,
    concept: 'Imagens em pixels',
    conceptId: 'pixels',
    story:
      'A vovó tricota suéteres de Natal com um código esperto: "3B 2V" quer dizer 3 pontos brancos e 2 vermelhos. Escolha a cor da lã e toque nos pontos para tricotar cada linha.',
    success: 'Guardar "quantos se repetem" em vez de cada ponto é compressão. Muitos formatos de imagem fazem assim.',
    sweaters: [
      {
        id: 'presente',
        name: 'Presente',
        palette: ['B', 'V', 'D'],
        rows: ['2B 1D 2B', '5V', '2V 1D 2V', '2V 1D 2V', '5V'],
        hint: 'Comece pela linha de cima: 2 brancos, 1 dourado, 2 brancos.',
        explanation: 'O laço dourado fica em cima e a fita desce pelo meio da caixa vermelha.',
      },
      {
        id: 'arvore',
        name: 'Arvorezinha',
        palette: ['B', 'G', 'D', 'P'],
        rows: ['2B 1D 2B', '2B 1G 2B', '1B 3G 1B', '5G', '2B 1P 2B'],
        hint: 'A árvore engorda de cima para baixo: 1, 3 e 5 pontos verdes.',
        explanation: 'Estrela dourada, três camadas verdes e o tronco escuro: 5 linhas, 25 pontos.',
      },
      {
        id: 'bengala',
        name: 'Bengala doce',
        palette: ['B', 'V'],
        rows: ['1B 2V 1B', '1V 2B 1V', '1V 3B', '1V 3B', '1V 3B'],
        hint: 'As três últimas linhas são iguais: 1 vermelho e 3 brancos.',
        explanation: 'A curva da bengala fica em cima e o cabo desce pela esquerda.',
      },
    ],
  },
  {
    id: 'sueter-completo',
    title: 'Suéter completo',
    xp: 25,
    concept: 'Imagens em pixels',
    conceptId: 'pixels',
    story:
      'Desenhos maiores, mais cores. Dica de tricoteira: o botão de balde pinta a linha inteira de uma vez com a cor escolhida, e depois você acerta os detalhes.',
    success: 'Quanto mais pontos iguais em sequência, mais o código encolhe. Um céu azul inteiro cabe em "40A".',
    sweaters: [
      {
        id: 'faixa',
        name: 'Faixa xadrez',
        palette: ['V', 'B'],
        rows: ['8V', '1B 1V 1B 1V 1B 1V 1B 1V', '1V 1B 1V 1B 1V 1B 1V 1B', '8V'],
        hint: 'O xadrez alterna: a segunda linha começa com branco e a terceira com vermelho.',
        explanation: 'Linhas lisas compactam muito ("8V"); o xadrez quase não compacta, porque nenhuma cor se repete em sequência.',
      },
      {
        id: 'rena',
        name: 'Rena',
        palette: ['B', 'D', 'P', 'V'],
        rows: ['1D 4B 1D', '1B 1D 2B 1D 1B', '1B 4D 1B', '1B 1P 2D 1P 1B', '2B 2D 2B', '2B 2V 2B'],
        hint: 'Os chifres ficam nas pontas da primeira linha. O nariz vermelho é a última linha.',
        explanation: 'Chifres, cabeça dourada, olhos pretos e o nariz vermelho: 36 pontos guardados em poucos códigos.',
      },
      {
        id: 'pinheiro',
        name: 'Pinheiro enfeitado',
        palette: ['B', 'G', 'D', 'V', 'P'],
        rows: ['3B 1D 3B', '3B 1G 3B', '2B 3G 2B', '1B 2G 1V 2G 1B', '7G', '3B 1P 3B'],
        hint: 'No meio da quarta linha há uma bola vermelha entre os verdes.',
        explanation: 'A estrela, as camadas, uma bola vermelha e o tronco: 42 pontos.',
      },
    ],
  },
];
