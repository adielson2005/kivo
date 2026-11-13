import * as Speech from 'expo-speech';

import { usePreferences } from '@/store/preferences';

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
    expect(options(0)).toMatchObject({ rate: 0.96, volume: 1, useApplicationAudioSession: false });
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
