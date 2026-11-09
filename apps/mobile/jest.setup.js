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

// O mascote anima em laço infinito; nos testes ele fica parado (mesmo desenho, sem timers).
globalThis.__KIVO_STATIC_MASCOT__ = true;
