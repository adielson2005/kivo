import type { HanoiLevel } from '@/domain/games/hanoi';

/** Torre de Hanói: uma torre por fase, de 2 a 5 discos. */
export const hanoiLevels: HanoiLevel[] = [
  {
    id: 'dois',
    title: 'Dois discos',
    xp: 15,
    discs: 2,
    concept: 'Regras do jogo',
    conceptId: 'recursao',
    story: 'Leve a torre da haste Início para a haste Destino. Um disco por vez, e nunca um disco maior em cima de um menor.',
    success: 'Com 2 discos: o pequeno vai para o meio, o grande para o destino, e o pequeno por cima. 3 movimentos.',
  },
  {
    id: 'tres',
    title: 'Três discos',
    xp: 25,
    discs: 3,
    concept: 'Problemas menores',
    conceptId: 'recursao',
    story: 'Com 3 discos, use o que aprendeu: tire os 2 de cima do caminho, mova o maior e coloque os 2 de volta por cima.',
    success: 'Mover 3 discos é mover 2, mover o maior e mover 2 de novo. O mínimo é 7.',
  },
  {
    id: 'quatro',
    title: 'Quatro discos',
    xp: 35,
    discs: 4,
    concept: 'Recursão',
    conceptId: 'recursao',
    story: 'Quatro discos: 15 movimentos no mínimo. A mesma ideia vale: a torre de 3 sai, o maior passa, a torre de 3 volta.',
    success: 'Resolver usando o mesmo problema, só que menor, é a recursão. Muitos programas funcionam assim.',
  },
  {
    id: 'cinco',
    title: 'A torre grande',
    xp: 45,
    discs: 5,
    concept: 'Crescimento exponencial',
    conceptId: 'recursao',
    story: 'Cinco discos pedem 31 movimentos. Cada disco a mais dobra o trabalho. Sem pressa: você pode recomeçar quando quiser.',
    success: 'Cada disco a mais dobra o trabalho: com 64 discos, seriam mais movimentos do que estrelas visíveis no céu.',
  },
];
