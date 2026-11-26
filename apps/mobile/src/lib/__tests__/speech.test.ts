import * as Speech from 'expo-speech';

import { setApiUrl } from '@/services/config';
import { usePreferences } from '@/store/preferences';

import { resetServerVoiceForTests, warmUpServerVoice } from '../serverVoice';
import { resetVoicesForTests, speak, stopSpeaking } from '../speech';

const speakMock = Speech.speak as jest.Mock;
const voicesMock = Speech.getAvailableVoicesAsync as jest.Mock;

const VOICES = [
  { identifier: 'pt-br-x-afs-local', name: 'pt-br-x-afs-local', language: 'pt-BR', quality: 'Default' },
  { identifier: 'pt-br-x-afs-network', name: 'pt-br-x-afs-network', language: 'pt-BR', quality: 'Default' },
  { identifier: 'en-us-x-sfg-local', name: 'en-us-x-sfg-local', language: 'en-US', quality: 'Default' },
  { identifier: 'fr-fr-x-fra-local', name: 'fr-fr-x-fra-local', language: 'fr-FR', quality: 'Default' },
];

beforeEach(() => {
  resetVoicesForTests();
  speakMock.mockClear();
  voicesMock.mockReset();
  voicesMock.mockResolvedValue(VOICES);
  usePreferences.setState({ voiceSpeed: 1 });
});

const options = (call: number) => speakMock.mock.calls[call][1];

describe('leitura em voz alta', () => {
  it('cada idioma com a sua voz, sempre a mesma', async () => {
    await speak('Algoritmo é uma receita.', 'pt-BR');
    await speak('Variável guarda um valor.', 'pt-BR');
    await speak('Algorithm', 'en-US');
    await speak('Algorithme', 'fr-FR');
    expect(speakMock.mock.calls.map((c) => [c[1].language, c[1].voice])).toEqual([
      ['pt-BR', 'pt-br-x-afs-local'],
      ['pt-BR', 'pt-br-x-afs-local'],
      ['en-US', 'en-us-x-sfg-local'],
      ['fr-FR', 'fr-fr-x-fra-local'],
    ]);
    // A lista de vozes é pedida uma vez só.
    expect(voicesMock).toHaveBeenCalledTimes(1);
  });

  it('ritmo do idioma vezes a velocidade escolhida; abaixa outros sons em vez de cortar', async () => {
    await speak('Oi.', 'pt-BR');
    usePreferences.setState({ voiceSpeed: 0.85 });
    await speak('Hello.', 'en-US');
    expect(options(0)).toMatchObject({ rate: 1, volume: 1, useApplicationAudioSession: false });
    expect(options(1).rate).toBeCloseTo(0.9 * 0.85);
  });

  it('texto longo vai em trechos, e o fim só conta no último', async () => {
    const onEnd = jest.fn();
    const long = 'Uma frase com várias palavras para ouvir. '.repeat(12);
    await speak(long, 'pt-BR', onEnd);
    const calls = speakMock.mock.calls.length;
    expect(calls).toBeGreaterThan(1);
    options(0).onDone();
    expect(onEnd).not.toHaveBeenCalled();
    options(calls - 1).onDone();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('sem vozes no navegador, fala com a voz padrão e não fica esperando de novo', async () => {
    jest.useFakeTimers();
    try {
      voicesMock.mockReturnValue(new Promise(() => undefined)); // "voiceschanged" nunca chega
      const first = speak('Oi.', 'pt-BR');
      await jest.advanceTimersByTimeAsync(1200);
      await first;
      expect(options(0)).toMatchObject({ language: 'pt-BR' });
      expect(options(0)).not.toHaveProperty('voice');

      await speak('De novo.', 'pt-BR'); // sem esperar outros 1,2 s
      expect(speakMock).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('uma fala nova interrompe a anterior, que termina', async () => {
    const first = jest.fn();
    await speak('Primeira.', 'pt-BR', first);
    await speak('Segunda.', 'pt-BR');
    expect(Speech.stop).toHaveBeenCalled();
    options(0).onStopped();
    expect(first).toHaveBeenCalledTimes(1);
    stopSpeaking();
  });
});

describe('voz do servidor (a Dora, igual em todos os sistemas e idiomas)', () => {
  type FakePlayer = {
    source: { uri: string };
    rate: number;
    play: jest.Mock;
    remove: jest.Mock;
    emit: (status: Record<string, unknown>) => void;
  };
  const audio = jest.requireMock('expo-audio') as { createAudioPlayer: jest.Mock; __players: FakePlayer[] };
  const realFetch = globalThis.fetch;
  let statusCalls = 0;
  let available = true;
  let languages: string[] | undefined = ['pt-BR', 'en-US', 'es-ES', 'fr-FR', 'zh-CN'];
  let generates: boolean | undefined;
  let version: string | undefined;

  const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));
  const texts = () => audio.__players.map((p) => new URL(p.source.uri).searchParams.get('text'));

  beforeEach(() => {
    resetServerVoiceForTests();
    audio.__players.length = 0;
    audio.createAudioPlayer.mockClear();
    statusCalls = 0;
    available = true;
    languages = ['pt-BR', 'en-US', 'es-ES', 'fr-FR', 'zh-CN'];
    generates = undefined;
    version = undefined;
    globalThis.fetch = jest.fn(async () => {
      statusCalls += 1;
      return { ok: true, json: async () => ({ available, voice: 'pf_dora', max_chars: 300, languages, generates, version }) };
    }) as unknown as typeof fetch;
    setApiUrl('http://api.test');
  });

  afterAll(() => {
    globalThis.fetch = realFetch;
    setApiUrl(null);
  });

  it('toca os trechos em ordem, adiantando o próximo, sem usar a voz do aparelho', async () => {
    const onEnd = jest.fn();
    usePreferences.setState({ voiceSpeed: 1.15 });
    // Uma frase por trecho: duas frases, dois áudios.
    await speak('Primeira frase, inteira num áudio só. Segunda parte, no fim.', 'pt-BR', onEnd);
    await flushPromises();

    const [first] = audio.__players;
    expect(first.source.uri).toMatch(/^http:\/\/api\.test\/api\/v1\/speech\?text=/);
    expect(first.rate).toBe(1.15);
    first.emit({ isLoaded: true });
    expect(first.play).toHaveBeenCalled();
    expect(audio.__players).toHaveLength(2); // o segundo já está sendo preparado

    const second = audio.__players[1];
    second.emit({ isLoaded: true }); // pronto antes da hora: espera a vez
    expect(second.play).not.toHaveBeenCalled();
    first.emit({ didJustFinish: true });
    expect(first.remove).toHaveBeenCalled();
    expect(second.play).toHaveBeenCalled();

    second.emit({ didJustFinish: true });
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(texts().join(' ')).toContain('Segunda parte, no fim.');
    expect(Speech.speak).not.toHaveBeenCalled();
  });

  it('outros idiomas também saem na voz da Dora, com a pronúncia do idioma', async () => {
    await speak('Algorithm', 'en-US');
    await flushPromises();
    const [player] = audio.__players;
    const url = new URL(player.source.uri);
    expect(url.searchParams.get('text')).toBe('Algorithm');
    expect(url.searchParams.get('lang')).toBe('en-US');
    player.emit({ isLoaded: true });
    expect(player.play).toHaveBeenCalled();
    expect(Speech.speak).not.toHaveBeenCalled();
  });

  it('o endereço leva a versão da voz: trocou a voz, o aparelho não toca o áudio antigo guardado', async () => {
    version = 'abc123';
    await speak('Oi.', 'pt-BR');
    await flushPromises();
    expect(new URL(audio.__players[0].source.uri).searchParams.get('v')).toBe('abc123');
  });

  it('português não manda o idioma: o áudio já guardado continua valendo', async () => {
    await speak('Oi.', 'pt-BR');
    await flushPromises();
    expect(new URL(audio.__players[0].source.uri).searchParams.has('lang')).toBe(false);
  });

  it('servidor antigo (sem a lista de idiomas): só português vai para ele', async () => {
    languages = undefined;
    await speak('Algorithm', 'en-US');
    expect(audio.createAudioPlayer).not.toHaveBeenCalled();
    expect(options(0)).toMatchObject({ language: 'en-US', voice: 'en-us-x-sfg-local' });
    await speak('Oi.', 'pt-BR');
    await flushPromises();
    expect(audio.__players).toHaveLength(1);
    expect(statusCalls).toBe(1);
  });

  it('voz do servidor desligada: usa a do aparelho, e pergunta uma vez só', async () => {
    available = false;
    await speak('Oi.', 'pt-BR');
    await speak('De novo.', 'pt-BR');
    expect(audio.createAudioPlayer).not.toHaveBeenCalled();
    expect(speakMock).toHaveBeenCalledTimes(2);
    expect(statusCalls).toBe(1);
  });

  it('o servidor falhou no meio: o resto sai na voz do aparelho, sem silêncio', async () => {
    const onEnd = jest.fn();
    await speak('Uma frase. '.repeat(30), 'pt-BR', onEnd);
    await flushPromises();
    const [first] = audio.__players;
    first.emit({ isLoaded: true });
    first.emit({ didJustFinish: true });
    audio.__players[1].emit({ error: 'HTTP 500' });
    await flushPromises();

    expect(speakMock).toHaveBeenCalled();
    expect(String(speakMock.mock.calls[0][0])).toContain('Uma frase.');
    // Depois de falhar, o servidor descansa: a próxima fala nem tenta.
    speakMock.mockClear();
    await speak('Outra.', 'pt-BR');
    expect(audio.__players).toHaveLength(3); // a 1ª e as duas adiantadas
    expect(speakMock).toHaveBeenCalledTimes(1);
  });

  it('servidor ainda acordando (sem resposta): espera por ele em vez de usar a voz do aparelho', async () => {
    let calls = 0;
    globalThis.fetch = jest.fn(async () => {
      calls += 1;
      if (calls < 3) throw new Error('rede');
      return { ok: true, json: async () => ({ available: true, voice: 'kivo', max_chars: 300, languages }) };
    }) as unknown as typeof fetch;
    jest.useFakeTimers();
    try {
      const talking = speak('Oi.', 'pt-BR');
      for (let i = 0; i < 5; i++) await jest.advanceTimersByTimeAsync(3_000);
      await talking;
    } finally {
      jest.useRealTimers();
    }
    expect(calls).toBe(3);
    expect(texts()).toEqual(['Oi.']);
    expect(speakMock).not.toHaveBeenCalled();
  });

  it('servidor só com áudio pronto: um trecho sem áudio sai no aparelho, e a Dora continua', async () => {
    generates = false;
    await speak('Trecho que ainda não tem áudio.', 'pt-BR');
    await flushPromises();
    audio.__players[0].emit({ error: 'HTTP 404' });
    await flushPromises();
    expect(speakMock).toHaveBeenCalledTimes(1);

    await speak('Outro trecho.', 'pt-BR');
    await flushPromises();
    expect(audio.__players).toHaveLength(2); // voltou a pedir ao servidor
    expect(statusCalls).toBe(1);
  });

  it('servidor só com áudio pronto, mas demorando (dormindo): a voz do servidor descansa', async () => {
    jest.useFakeTimers();
    try {
      generates = false;
      const first = speak('Oi.', 'pt-BR');
      await jest.advanceTimersByTimeAsync(0);
      await first;
      await jest.advanceTimersByTimeAsync(20_000); // a primeira frase espera o servidor acordar
      expect(speakMock).not.toHaveBeenCalled();
      await jest.advanceTimersByTimeAsync(40_000); // não acordou a tempo
      expect(speakMock).toHaveBeenCalledTimes(1);
      await speak('De novo.', 'pt-BR');
      expect(audio.__players).toHaveLength(1);
      expect(speakMock).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('uma frase do meio sem áudio: a que toca vai até o fim, só a que falta sai no aparelho e a Dora volta', async () => {
    generates = false;
    const onEnd = jest.fn();
    await speak('Primeira frase. Segunda frase. Terceira frase.', 'pt-BR', onEnd);
    await flushPromises();
    const [first] = audio.__players;
    first.emit({ isLoaded: true });
    const second = audio.__players[1];
    second.emit({ error: 'HTTP 404' }); // a próxima não tem áudio, enquanto a primeira toca
    expect(first.remove).not.toHaveBeenCalled();
    expect(speakMock).not.toHaveBeenCalled();

    first.emit({ didJustFinish: true });
    await flushPromises();
    expect(speakMock).toHaveBeenCalledTimes(1);
    expect(speakMock.mock.calls[0][0]).toBe('Segunda frase.');
    expect(audio.__players).toHaveLength(3); // a terceira já está baixando

    options(0).onDone();
    const third = audio.__players[2];
    third.emit({ isLoaded: true });
    expect(third.play).toHaveBeenCalled();
    third.emit({ didJustFinish: true });
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(speakMock).toHaveBeenCalledTimes(1);
  });

  it('ao abrir o app, já acorda o servidor e descobre a voz (uma vez só)', async () => {
    warmUpServerVoice();
    await flushPromises();
    expect(statusCalls).toBe(1);
    await speak('Oi.', 'pt-BR');
    await flushPromises();
    expect(audio.__players).toHaveLength(1);
    expect(statusCalls).toBe(1);
  });

  it('parar (ou outra fala começar) encerra a voz do servidor e libera os players', async () => {
    const onEnd = jest.fn();
    await speak('Primeira.', 'pt-BR', onEnd);
    await flushPromises();
    const [first] = audio.__players;
    first.emit({ isLoaded: true });

    stopSpeaking();
    expect(first.remove).toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalledTimes(1);
    first.emit({ didJustFinish: true }); // evento atrasado não faz nada
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});
