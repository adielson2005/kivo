/* global jest */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Leitura em voz alta: nos testes só registramos as chamadas.
jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(() => Promise.resolve()),
  isSpeakingAsync: jest.fn(() => Promise.resolve(false)),
  // Um aparelho com vozes comuns (a escolha da voz é testada em lib/__tests__/voices.test.ts).
  getAvailableVoicesAsync: jest.fn(() =>
    Promise.resolve([
      { identifier: 'pt-br-x-afs-network', name: 'pt-br-x-afs-network', language: 'pt-BR', quality: 'Default' },
      { identifier: 'pt-br-x-afs-local', name: 'pt-br-x-afs-local', language: 'pt-BR', quality: 'Default' },
      { identifier: 'en-us-x-sfg-local', name: 'en-us-x-sfg-local', language: 'en-US', quality: 'Default' },
    ]),
  ),
}));

// Áudio (voz do servidor): players de mentira; os testes disparam os eventos com `emit`.
jest.mock('expo-audio', () => {
  const players = [];
  const createAudioPlayer = jest.fn((source) => {
    const listeners = [];
    const player = {
      source,
      isLoaded: false,
      playing: false,
      rate: 1,
      addListener: jest.fn((_event, cb) => {
        listeners.push(cb);
        return { remove: () => undefined };
      }),
      play: jest.fn(() => {
        player.playing = true;
      }),
      pause: jest.fn(() => {
        player.playing = false;
      }),
      remove: jest.fn(),
      setPlaybackRate: jest.fn((rate) => {
        player.rate = rate;
      }),
      emit: (status) => {
        if ('isLoaded' in status) player.isLoaded = status.isLoaded;
        for (const cb of listeners) cb({ didJustFinish: false, error: null, isLoaded: player.isLoaded, ...status });
      },
    };
    players.push(player);
    return player;
  });
  return { createAudioPlayer, setAudioModeAsync: jest.fn(() => Promise.resolve()), __players: players };
});

// Cofre do aparelho (tokens): nos testes, um mapa em memória.
jest.mock('expo-secure-store', () => {
  const vault = new Map();
  return {
    setItemAsync: jest.fn(async (key, value) => {
      vault.set(key, value);
    }),
    getItemAsync: jest.fn(async (key) => vault.get(key) ?? null),
    deleteItemAsync: jest.fn(async (key) => {
      vault.delete(key);
    }),
  };
});

// O mascote anima em laço infinito; nos testes ele fica parado (mesmo desenho, sem timers).
globalThis.__KIVO_STATIC_MASCOT__ = true;
