/* global jest */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Leitura em voz alta: nos testes só registramos as chamadas.
jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(() => Promise.resolve()),
  isSpeakingAsync: jest.fn(() => Promise.resolve(false)),
}));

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
