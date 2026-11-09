import { completeCodeLevels } from '@/content/completeCodeLevels';
import { lessonById } from '@/content/lessons';
import { lightningRounds } from '@/content/lightningRounds';
import { memoryLevels } from '@/content/memoryLevels';
import { readingStyle } from '@/hooks/useReading';

import { checkBlanks, countBlanks, nextEmpty, splitLine } from '../games/completeCode';
import { roundScore } from '../games/lightning';
import { allMatched, isMatch } from '../games/memory';
import { speechFor } from '../lessonSpeech';

describe('Complete o Código', () => {
  it('divide a linha em código e lacunas', () => {
    expect(splitLine('pontos = pontos {{0}} 5')).toEqual([{ text: 'pontos = pontos ' }, { blank: 0 }, { text: ' 5' }]);
    expect(splitLine('{{0}} nota >= 6{{1}}')).toEqual([{ blank: 0 }, { text: ' nota >= 6' }, { blank: 1 }]);
  });

  it.each(completeCodeLevels.map((l) => [l.id, l]))('fase %s: lacunas = respostas, e as respostas passam', (_, l) => {
    expect(countBlanks(l)).toBe(l.answers.length);
    expect(checkBlanks(l, l.answers)).toEqual({ correct: true, wrong: [] });
  });

  it('aponta só as lacunas erradas (vazia também conta)', () => {
    const l = completeCodeLevels[0];
    expect(checkBlanks(l, ['Olá!', 'print'])).toEqual({ correct: false, wrong: [0] });
    expect(checkBlanks(l, [null, null]).wrong).toEqual([0, 1]);
  });

  it('avança para a próxima lacuna vazia, dando a volta', () => {
    expect(nextEmpty([null, 'x', null], 0)).toBe(2);
    expect(nextEmpty([null, 'x', 'y'], 2)).toBe(0);
    expect(nextEmpty(['a', 'b'], 0)).toBe(-1);
  });
});

describe('Memória Tecnológica', () => {
  const level = memoryLevels[0];
  it('combina palavra e significado do mesmo par', () => {
    expect(isMatch('hardware', 'hardware')).toBe(true);
    expect(isMatch('hardware', 'software')).toBe(false);
  });
  it('termina quando todos os pares foram ligados', () => {
    expect(allMatched(level, ['hardware', 'software'])).toBe(false);
    expect(allMatched(level, level.pairs.map((p) => p.id))).toBe(true);
  });
});

describe('Desafio Relâmpago', () => {
  const round = lightningRounds[0];
  it('rodada vencida com 60% de acertos; XP proporcional', () => {
    const s = roundScore(round, [true, true, false, true, false]);
    expect(s).toMatchObject({ correct: 3, total: 5, passed: true, xp: Math.round((round.xp * 3) / 5), bestStreak: 2 });
  });
  it('abaixo do mínimo não dá XP, mas conta a melhor sequência', () => {
    expect(roundScore(round, [true, false, false, true, false])).toMatchObject({ passed: false, xp: 0, bestStreak: 1 });
  });
  it('rodada perfeita', () => {
    expect(roundScore(round, [true, true, true, true, true])).toMatchObject({ passed: true, xp: round.xp, bestStreak: 5 });
  });
});

describe('Ouvir: texto falado de cada etapa', () => {
  const lesson = lessonById('variaveis')!;
  it('lê a pergunta, o código sem comentários e as opções com letras', () => {
    const step = lesson.steps.find((s) => s.kind === 'choice')!;
    const text = speechFor(lesson, step);
    expect(text).toContain('Depois destas duas linhas, quanto vale pontos?');
    expect(text).toContain('Código: pontos = 10. pontos = pontos + 5.');
    expect(text).toContain('Opção A: 10.');
    expect(text).toContain('Opção B: 15.');
  });
  it('remove a marcação de termos e destaques', () => {
    const step = lesson.steps.find((s) => s.kind === 'explain')!;
    const text = speechFor(lesson, step);
    expect(text).not.toMatch(/\[\[|\*\*|`/);
    expect(text).toContain('Uma variável guarda uma informação');
  });
});

describe('Ajustes de leitura', () => {
  it('padrão mantém a tipografia', () => {
    expect(readingStyle('body', 1, false)).toEqual({ fontSize: 16, lineHeight: 24, letterSpacing: undefined });
  });
  it('texto maior escala tamanho e entrelinha', () => {
    expect(readingStyle('body', 1.3, false)).toMatchObject({ fontSize: 21, lineHeight: 31 });
  });
  it('leitura facilitada abre letras e linhas', () => {
    const s = readingStyle('body', 1, true);
    expect(s.lineHeight).toBe(29);
    expect(s.letterSpacing).toBeGreaterThanOrEqual(0.5);
  });
});
