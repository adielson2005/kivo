import type { QuickChallenge } from '@/content/quickChallenges';

import { botChoice, duelHeadline, duelShareText, duelWinner, KIVO_SKILL } from '../duel';
import { seeded } from '@/lib/random';

const q: QuickChallenge = {
  id: 'x',
  question: 'q?',
  options: [
    { id: 'a', text: 'certa' },
    { id: 'b', text: 'errada 1' },
    { id: 'c', text: 'errada 2' },
  ],
  correct: 'a',
  explanation: 'porque sim',
  conceptId: 'tecnologia',
};

describe('botChoice', () => {
  it('acerta quando o sorteio fica abaixo da habilidade', () => {
    const rand = () => 0.1; // < KIVO_SKILL
    expect(botChoice(q, KIVO_SKILL, rand)).toBe('a');
  });

  it('erra (escolhe uma alternativa errada) quando o sorteio passa da habilidade', () => {
    let calls = 0;
    const rand = () => (calls++ === 0 ? 0.99 : 0); // 1ª: não acerta; 2ª: índice 0 dos errados
    const pick = botChoice(q, KIVO_SKILL, rand);
    expect(pick).not.toBe('a');
    expect(['b', 'c']).toContain(pick);
  });

  it('com uma habilidade forte, acerta a maioria (sorteio previsível)', () => {
    const rand = seeded(7);
    let hits = 0;
    for (let i = 0; i < 200; i++) if (botChoice(q, 0.7, rand) === 'a') hits += 1;
    expect(hits).toBeGreaterThan(110);
    expect(hits).toBeLessThan(190);
  });
});

describe('duelWinner', () => {
  it.each([
    [3, 2, 'you'],
    [1, 4, 'rival'],
    [2, 2, 'tie'],
  ])('%d x %d → %s', (you, rival, out) => {
    expect(duelWinner(you, rival)).toBe(out);
  });
});

describe('duelHeadline e duelShareText', () => {
  it('modo Kivo celebra a vitória do jogador', () => {
    expect(duelHeadline('kivo', 4, 2)).toMatch(/venceu o Kivo/i);
  });
  it('modo amigo aponta o jogador vencedor', () => {
    expect(duelHeadline('friend', 2, 5)).toMatch(/Jogador 2/);
  });
  it('texto de compartilhar traz o placar', () => {
    expect(duelShareText(4, 1)).toMatch(/4 de 5/);
  });
});
