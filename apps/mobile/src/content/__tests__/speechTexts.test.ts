import { sumText } from '@/domain/games/binary';
import { combinations, evaluate, valuesText } from '@/domain/games/gates';
import { cheapest } from '@/domain/games/graph';
import { minMoves } from '@/domain/games/hanoi';
import { hex, offChannels } from '@/domain/games/rgb';
import { inversions } from '@/domain/games/sort';
import { plainText } from '@/domain/richText';
import { spoken, withoutXp, withXp } from '@/domain/spoken';
import { serverChunks } from '@/lib/voices';

import { binaryLevels } from '../binaryLevels';
import { terms } from '../dictionary';
import { gatesLevels } from '../gatesLevels';
import { graphLevels } from '../graphLevels';
import { guessLevels } from '../guessLevels';
import { hanoiLevels } from '../hanoiLevels';
import { lessons } from '../lessons';
import { rgbLevels } from '../rgbLevels';
import { robotLevels } from '../robotLevels';
import { sortLevels } from '../sortLevels';
import { speechChunks } from '../speechTexts';

type Fs = { writeFileSync(path: string, data: string, encoding: 'utf8'): void };
const fs = jest.requireActual<Fs>('fs');

/** Mesmo limite da API (KIVO_TTS_MAX_CHARS, padrão 300). */
const API_MAX_CHARS = 300;

describe('lista de falas (áudios da Dora gerados de antemão)', () => {
  const list = speechChunks();

  it('cobre o conteúdo, em trechos que a API aceita', () => {
    expect(list.length).toBeGreaterThan(500);
    for (const { lang, text } of list) {
      expect(['pt-BR', 'en-US', 'es-ES', 'fr-FR', 'zh-CN']).toContain(lang);
      expect(text.trim()).toBe(text);
      expect(text.length).toBeGreaterThan(0);
      expect(text.length).toBeLessThanOrEqual(API_MAX_CHARS);
    }
    expect(new Set(list.map((s) => `${s.lang}|${s.text}`)).size).toBe(list.length);
  });

  it('tem os mesmos trechos que o botão "Ouvir" pede', () => {
    const has = (lang: string, text: string) => list.some((s) => s.lang === lang && s.text === text);
    const term = terms[0];
    for (const chunk of serverChunks(spoken.term.simple(term))) expect(has('pt-BR', chunk)).toBe(true);
    expect(has('en-US', term.translations.en)).toBe(true);
    expect(has('zh-CN', term.translations.zh.hanzi)).toBe(true);
    // A primeira etapa da primeira aula começa pelo título.
    expect(list.some((s) => s.lang === 'pt-BR' && s.text.startsWith(lessons[0].title))).toBe(true);
    expect(has('pt-BR', spoken.sample)).toBe(true);
  });

  it('os retornos dos jogos têm a Dora em todas as frases, mesmo com contagens e escolhas', () => {
    const has = (text: string) => serverChunks(plainText(text)).every((chunk) => list.some((s) => s.lang === 'pt-BR' && s.text === chunk));
    const fb = (title: string, body: string) => spoken.feedback(withXp(title, 20), body);

    const sortLevel = sortLevels[1];
    const round = sortLevel.rounds[0];
    const fewest = inversions(round.values);
    expect(has(fb(spoken.sort.right, `${spoken.sort.solved(fewest + 4, fewest, round.explanation)} ${sortLevel.success}`))).toBe(true);
    expect(has(fb(spoken.hanoi.right, `${spoken.hanoi.solved(minMoves(3) + 2, minMoves(3))} ${hanoiLevels[1].success}`))).toBe(true);

    const guess = guessLevels[2].rounds[0];
    expect(has(fb(spoken.guess.right, spoken.guess.solved(guess, guess.maxTries + 3)))).toBe(true);

    const puzzle = gatesLevels[0].puzzles[0];
    const values = combinations(puzzle.inputs)[1];
    expect(has(fb(spoken.gates.wrong, spoken.gates.wrongBody(valuesText(puzzle.inputs, values), evaluate(puzzle.expr, values))))).toBe(true);

    const robotMap = robotLevels[0].maps[0];
    expect(has(fb(spoken.robot.right, spoken.robot.solved(robotMap.maxBlocks, robotMap.explanation)))).toBe(true);

    const target = rgbLevels[0].targets[0];
    expect(has(fb(spoken.rgb.right, spoken.rgb.solved(target.name, hex(target.rgb), target.explanation)))).toBe(true);
    expect(has(fb(spoken.rgb.wrong, spoken.rgb.wrongBody(offChannels([0, 0, 0], [255, 255, 255]))))).toBe(true);

    // Caminho Mais Curto: o caminho mais barato (com os nomes dos pontos) e o custo de cada outro.
    const graphMap = graphLevels[0].maps[0];
    const best = cheapest(graphMap) ?? 0;
    expect(list.some((s) => s.text.endsWith(`: custo ${best}.`))).toBe(true);
    const costs = list.filter((s) => s.text.startsWith('Seu caminho custa')).map((s) => Number(s.text.match(/\d+/)?.[0]));
    expect(costs.length).toBeGreaterThan(3);
    expect(costs.every((c) => c > 0)).toBe(true);

    const binary = binaryLevels[3];
    const on = Array.from({ length: binary.bits }, (_, i) => i % 3 === 0);
    expect(has(fb(spoken.binary.wrong, spoken.binary.wrongBody(sumText(on), binary.targets[0].value)))).toBe(true);
    // A última resposta de uma fase junta a explicação e o fecho da fase: as duas com áudio.
    const last = binary.targets[binary.targets.length - 1];
    expect(has(fb(spoken.binary.right, `${last.explanation} ${binary.success}`))).toBe(true);
  });

  it('o XP fica na tela, mas não na fala', () => {
    expect(withXp('Bug corrigido!', 15)).toBe('Bug corrigido! +15 XP');
    expect(withXp('Bug corrigido!', 0)).toBe('Bug corrigido!');
    expect(spoken.feedback(withXp('Bug corrigido!', 15), 'Boa.')).toBe('Bug corrigido! Boa.');
    expect(spoken.feedback('Dica', 'Olhe de novo.')).toBe('Dica. Olhe de novo.');
    expect(withoutXp('Funcionou! +20 XP')).toBe('Funcionou!');
  });

  // Gera o arquivo para `python -m kivo_api.speech_warm` (ver docs/deploy.md).
  const out = process.env.SPEECH_TEXTS_OUT;
  (out ? it : it.skip)('grava a lista em SPEECH_TEXTS_OUT', () => {
    fs.writeFileSync(out as string, JSON.stringify(list, null, 1), 'utf8');
  });
});
