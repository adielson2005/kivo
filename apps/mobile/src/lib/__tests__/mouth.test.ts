import type { AudioPlayer } from 'expo-audio';

import { type Cue, currentMouth, fetchCues, mouthAt, resetMouthForTests, startTalking, stopTalking } from '../mouth';

const cues: Cue[] = [
  [0, 'X'],
  [40, 'A'],
  [120, 'E'],
  [300, 'X'],
];

beforeEach(() => resetMouthForTests());

describe('boca do mascote', () => {
  it('a forma é a da última marca que já passou', () => {
    expect(mouthAt(cues, 0)).toBe('X');
    expect(mouthAt(cues, 39)).toBe('X');
    expect(mouthAt(cues, 40)).toBe('A');
    expect(mouthAt(cues, 200)).toBe('E');
    expect(mouthAt(cues, 5000)).toBe('X');
    expect(mouthAt([], 100)).toBe('X');
  });

  it('segue o instante do áudio que está tocando', async () => {
    const player = { currentTime: 0.05 } as AudioPlayer;
    startTalking(player, Promise.resolve(cues));
    await Promise.resolve();
    expect(currentMouth()).toBe('A');
    (player as { currentTime: number }).currentTime = 0.2;
    expect(currentMouth()).toBe('E');
    stopTalking();
    expect(currentMouth()).toBeNull();
  });

  it('sem as marcas (voz do aparelho), abre e fecha num ritmo de fala', () => {
    startTalking(null);
    const start = Date.now();
    const shapes = new Set(Array.from({ length: 16 }, (_, i) => currentMouth(start + i * 95)));
    expect(shapes.size).toBeGreaterThan(3);
    expect(shapes.has('X')).toBe(true);
  });

  it('busca as marcas uma vez por endereço e ignora resposta estranha', async () => {
    const fetchMock = jest.fn(async () => ({ ok: true, json: async () => ({ cues: [[0, 'X'], [40, 'Z'], [80, 'O']] }) }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    expect(await fetchCues('https://api/x')).toEqual([[0, 'X'], [80, 'O']]);
    expect(await fetchCues('https://api/x')).toEqual([[0, 'X'], [80, 'O']]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    // Ainda sem boca (áudio sendo gerado): pergunta de novo na próxima vez.
    const later = jest.fn(async () => ({ ok: false }));
    globalThis.fetch = later as unknown as typeof fetch;
    expect(await fetchCues('https://api/y')).toBeNull();
    expect(await fetchCues('https://api/y')).toBeNull();
    expect(later).toHaveBeenCalledTimes(2);
  });
});
