import { algorithmLevels } from '@/content/algorithmLevels';
import { bugHuntLevels } from '@/content/bugHuntLevels';

import { checkAlgorithm, shuffleBlocks } from '../games/algorithm';
import { applyFix, bugLevelXp, checkFix, checkLine } from '../games/bugHunt';

const level = (id: string) => algorithmLevels.find((l) => l.id === id)!;

describe('Organize o Algoritmo', () => {
  it.each(algorithmLevels.map((l) => [l.id, l]))('a solução canônica da fase %s é aceita', (_, l) => {
    expect(checkAlgorithm(l, l.solution).correct).toBe(true);
  });

  it('aceita outra ordem válida quando a fase usa dependências', () => {
    const cafe = level('cafe');
    // Pegar a xícara depois de ferver a água também está certo.
    const alt = ['po', 'ferver', 'xicara', 'despejar', 'servir'];
    expect(checkAlgorithm(cafe, alt).correct).toBe(true);
  });

  it('explica a dependência quebrada', () => {
    const r = checkAlgorithm(level('cafe'), ['xicara', 'po', 'despejar', 'ferver', 'servir']);
    expect(r.correct).toBe(false);
    expect(r.issue?.message).toMatch(/água precisa estar quente/);
    expect(r.slots[2]).toBe('wrong');
    expect(r.slots[0]).toBe('ok');
  });

  it('marca o bloco distrator com a explicação', () => {
    const planta = level('planta');
    const r = checkAlgorithm(planta, ['medir', 'se', 'sempre', 'senao', 'esperar']);
    expect(r.correct).toBe(false);
    expect(r.slots[2]).toBe('wrong');
    expect(r.issue?.blockId).toBe('sempre');
    expect(r.issue?.message).toMatch(/ignora a condição/);
  });

  it('na ordem estrita aponta a primeira posição errada', () => {
    const r = checkAlgorithm(level('codigo'), ['nota', 'else', 'ap', 'if', 'rec']);
    expect(r.correct).toBe(false);
    expect(r.issue?.blockId).toBe('else');
  });

  it('sequência incompleta não é aprovada', () => {
    const l = level('louca');
    expect(checkAlgorithm(l, l.solution.slice(0, 3)).correct).toBe(false);
  });

  it('o embaralhamento nunca entrega a resposta pronta', () => {
    for (const l of algorithmLevels) {
      for (let seed = 1; seed < 30; seed++) {
        const order = shuffleBlocks(l.blocks, seed).map((b) => b.id);
        expect(order).not.toEqual(l.blocks.map((b) => b.id));
        expect([...order].sort()).toEqual(l.blocks.map((b) => b.id).sort());
      }
    }
  });

  it('dificuldade progressiva: sequência → condição → repetição → código', () => {
    expect(algorithmLevels.map((l) => l.concept)).toEqual(['Sequência', 'Condição', 'Repetição', 'Condição em Python', 'Percorrer uma lista', 'Funções em Python']);
    expect(algorithmLevels.slice(1).every((l) => l.blocks.some((b) => b.distractor))).toBe(true);
  });
});

describe('Encontre o Erro', () => {
  it.each(bugHuntLevels.map((l) => [l.id, l]))('fase %s é consistente', (_, l) => {
    expect(l.bugLine).toBeGreaterThanOrEqual(0);
    expect(l.bugLine).toBeLessThan(l.lines.length);
    expect(l.fixes.filter((f) => f.correct)).toHaveLength(1);
    expect(l.hints.length).toBeGreaterThanOrEqual(2);
    expect(l.fixes.every((f) => f.why.length > 10)).toBe(true);
  });

  it('dá dicas graduais ao errar a linha', () => {
    const l = bugHuntLevels[0];
    const wrong = (l.bugLine + 1) % l.lines.length;
    expect(checkLine(l, wrong, 0)).toEqual({ found: false, hint: l.hints[0] });
    expect(checkLine(l, wrong, 1).hint).toBe(l.hints[1]);
    expect(checkLine(l, wrong, 9).hint).toBe(l.hints[l.hints.length - 1]);
    expect(checkLine(l, l.bugLine, 3)).toEqual({ found: true });
  });

  it('explica por que uma correção errada não resolve', () => {
    const l = bugHuntLevels.find((x) => x.id === 'media-ia')!;
    expect(checkFix(l, 'a')).toEqual({ correct: false, why: expect.stringMatching(/escondido/) });
    expect(checkFix(l, 'b').correct).toBe(true);
  });

  it('aplica a correção só na linha do erro', () => {
    const l = bugHuntLevels[0];
    const correct = l.fixes.find((f) => f.correct)!;
    const fixed = applyFix(l, correct.id);
    expect(fixed[l.bugLine]).toBe(correct.line);
    expect(fixed.filter((x, i) => x !== l.lines[i])).toHaveLength(1);
  });

  it('XP considera tentativas extras, com piso', () => {
    const l = bugHuntLevels[0];
    expect(bugLevelXp(l, 0, 0)).toBe(l.xp);
    expect(bugLevelXp(l, 1, 1)).toBe(l.xp - 10);
    expect(bugLevelXp(l, 10, 10)).toBe(Math.round(l.xp * 0.4));
  });

  it('inclui revisão de código gerado por IA (trilha Vibe Coding)', () => {
    expect(bugHuntLevels.some((l) => l.aiGenerated)).toBe(true);
  });
});
