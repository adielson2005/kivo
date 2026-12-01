import type { SackLevel } from '@/domain/games/natal/saco';

/** Saco do Noel: a maior alegria sem passar do peso. */
export const sacoLevels: SackLevel[] = [
  {
    id: 'primeiro-saco',
    title: 'O primeiro saco',
    xp: 20,
    concept: 'Escolhas e otimização',
    conceptId: 'otimizacao',
    story:
      'O saco do Papai Noel aguenta um peso máximo. Cada presente tem um peso e uma quantidade de alegria. Escolha os presentes que dão MAIS alegria sem passar do peso.',
    success: 'Escolher a melhor combinação com um limite é otimização. Pegar o "melhor" primeiro nem sempre dá o melhor total.',
    sacks: [
      {
        id: 'bicicleta',
        capacity: 10,
        gifts: [
          {
            id: 'g1',
            name: 'Bicicleta',
            icon: 'bicicleta',
            weight: 8,
            joy: 10,
          },
          { id: 'g2', name: 'Livro', icon: 'livro', weight: 2, joy: 4 },
          { id: 'g3', name: 'Bola', icon: 'bola', weight: 3, joy: 5 },
          { id: 'g4', name: 'Urso', icon: 'urso', weight: 4, joy: 6 },
        ],
        hint: 'A bicicleta dá a maior alegria sozinha, mas ocupa quase o saco todo. E os três menores juntos?',
        explanation: 'Livro, bola e urso pesam 9 kg e dão 15 de alegria. Bicicleta e livro dão só 14.',
      },
      {
        id: 'dupla',
        capacity: 7,
        gifts: [
          { id: 'g1', name: 'Boneca', icon: 'boneca', weight: 4, joy: 7 },
          { id: 'g2', name: 'Trem', icon: 'trem', weight: 3, joy: 6 },
          { id: 'g3', name: 'Videogame', icon: 'jogo', weight: 5, joy: 8 },
          { id: 'g4', name: 'Tintas', icon: 'tinta', weight: 2, joy: 3 },
        ],
        hint: 'O videogame é o mais alegre, mas o que cabe junto com ele?',
        explanation: 'Boneca e trem: 7 kg e 13 de alegria. Videogame e tintas dão só 11.',
      },
      {
        id: 'tres-pequenos',
        capacity: 12,
        gifts: [
          { id: 'g1', name: 'Patins', icon: 'patins', weight: 6, joy: 9 },
          { id: 'g2', name: 'Violão', icon: 'violao', weight: 7, joy: 11 },
          { id: 'g3', name: 'Bola', icon: 'bola', weight: 3, joy: 4 },
          { id: 'g4', name: 'Livro', icon: 'livro', weight: 2, joy: 3 },
          { id: 'g5', name: 'Urso', icon: 'urso', weight: 4, joy: 5 },
        ],
        hint: 'Tente encher o saco até os 12 kg certinhos.',
        explanation: 'Violão, bola e livro: 12 kg e 18 de alegria. Nenhuma outra combinação passa disso.',
      },
    ],
  },
  {
    id: 'saco-cheio',
    title: 'Saco cheio',
    xp: 30,
    concept: 'Escolhas e otimização',
    conceptId: 'otimizacao',
    story: 'Mais presentes, mais combinações. Anote de cabeça as melhores e compare: às vezes duas escolhas diferentes empatam no topo.',
    success:
      'Com poucos presentes dá para testar todas as combinações. Com centenas, os programadores usam técnicas como a programação dinâmica.',
    sacks: [
      {
        id: 'seis',
        capacity: 15,
        gifts: [
          {
            id: 'g1',
            name: 'Bicicleta',
            icon: 'bicicleta',
            weight: 9,
            joy: 12,
          },
          { id: 'g2', name: 'Videogame', icon: 'jogo', weight: 5, joy: 7 },
          { id: 'g3', name: 'Boneca', icon: 'boneca', weight: 6, joy: 8 },
          { id: 'g4', name: 'Livro', icon: 'livro', weight: 3, joy: 4 },
          { id: 'g5', name: 'Tintas', icon: 'tinta', weight: 2, joy: 3 },
          { id: 'g6', name: 'Bola', icon: 'bola', weight: 4, joy: 5 },
        ],
        hint: 'Várias combinações chegam a 20 de alegria. Alguma passa disso?',
        explanation: 'O máximo é 20: por exemplo, bicicleta e boneca, ou videogame, boneca e bola.',
      },
      {
        id: 'grande',
        capacity: 20,
        gifts: [
          { id: 'g1', name: 'Violão', icon: 'violao', weight: 11, joy: 15 },
          { id: 'g2', name: 'Patins', icon: 'patins', weight: 8, joy: 10 },
          { id: 'g3', name: 'Trem', icon: 'trem', weight: 7, joy: 9 },
          { id: 'g4', name: 'Urso', icon: 'urso', weight: 5, joy: 6 },
          { id: 'g5', name: 'Livro', icon: 'livro', weight: 3, joy: 4 },
          { id: 'g6', name: 'Videogame', icon: 'jogo', weight: 6, joy: 8 },
        ],
        hint: 'O violão pesa 11. Com os 9 kg que sobram, qual é a melhor dupla?',
        explanation: 'Violão, videogame e livro: 20 kg e 27 de alegria. Os patins e o trem juntos pesam 15 e dão só 19.',
      },
    ],
  },
];
